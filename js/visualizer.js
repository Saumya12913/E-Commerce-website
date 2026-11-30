/**
 * ShopSphere 2.0 — AI Virtual Try-On Studio
 *
 * Modular architecture:
 *  - classifyProductTryOn(product): category-aware routing (Garment Transfer, Footwear,
 *    Face Eyewear/Audio, Wrist Watch, Accessories, or explicitly Unsupported Categories)
 *  - validateImagePixels(img): deterministic resolution, brightness & sharpness checks
 *  - detectBodyLandmarks(canvas, workflow): lazy-loads @mediapipe/tasks-vision PoseLandmarker
 *    when available in browser without blocking main app load or fabricating fake detections
 *  - runVirtualTryOnAI(payload, onStage, signal): clean provider/proxy fetch abstraction
 *    with AbortController cancellation, timeout, error handling & zero hardcoded secrets
 *  - openVisualizer(productId, initialVariant): 3-panel Studio UI with Before/After slider,
 *    separate Basic Manual Preview mode, camera capture, variant sync & strict privacy cleanup
 */
(function (SS) {
  'use strict';

  const VTO_CONFIG_KEY = 'shopsphere_v1_vto_provider'; // non-secret proxy URL & adapter only (never keys/photos)
  const MAX_INPUT_BYTES = 12 * 1024 * 1024;
  const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
  const MAX_WORKING_DIM = 1024;

  const TRYON_STAGES = [
    'Preparing photograph',
    'Analyzing body position',
    'Processing selected garment',
    'Generating virtual try-on',
    'Preparing final preview',
  ];

  // Runtime state strictly in memory (never persists user photos to LocalStorage)
  const studioState = {
    isOpen: false,
    productId: null,
    selectedVariant: {},
    garmentImageIdx: 0,
    personObjectUrl: null,
    personDataUrl: null,
    personMeta: null, // { width, height, luma, sharpness, warnings, errors }
    cropZoom: 1,
    cropOffsetY: 0,
    consentGiven: false,
    landmarks: null, // MediaPipe detected normalized landmarks or null
    poseStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'unavailable'
    poseMessage: '',
    showLandmarks: false,
    mode: 'ai', // 'ai' | 'manual_preview'
    aiStatus: 'idle', // 'idle' | 'loading' | 'success' | 'error'
    aiStageIdx: 0,
    aiError: '',
    generatedDataUrl: null,
    generatedSignature: null,
    sliderPct: 50,
    zoomPct: 100,
    isFullscreen: false,
    abortCtrl: null,
    cameraStream: null,
    // Separate non-AI basic manual preview controls
    manual: { x: 0.5, y: 0.48, scale: 0.45, rot: 0, opacity: 0.92, cutout: true },
  };

  let poseLandmarkerPromise = null;
  let poseLandmarkerInstance = null;

  function loadProviderConfig() {
    try {
      const raw = localStorage.getItem(VTO_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            endpointUrl: String(parsed.endpointUrl || '').trim(),
            adapterType: parsed.adapterType === 'gradio_vton' ? 'gradio_vton' : 'rest_json',
            timeoutMs: Math.max(5000, Math.min(120000, Number(parsed.timeoutMs) || 35000)),
          };
        }
      }
    } catch {
      // ignore corrupt storage
    }
    return { endpointUrl: '', adapterType: 'rest_json', timeoutMs: 35000 };
  }

  function saveProviderConfig(cfg) {
    try {
      localStorage.setItem(
        VTO_CONFIG_KEY,
        JSON.stringify({
          endpointUrl: String(cfg?.endpointUrl || '').trim(),
          adapterType: cfg?.adapterType === 'gradio_vton' ? 'gradio_vton' : 'rest_json',
          timeoutMs: Math.max(5000, Math.min(120000, Number(cfg?.timeoutMs) || 35000)),
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  function classifyProductTryOn(product) {
    if (!product) {
      return { supported: false, workflow: 'unsupported', label: 'Unsupported Category', garmentCategory: 'unsupported', fullBodyRequired: false, needsLandmark: 'none', guidance: '' };
    }
    const sub = `${product.name} ${product.specs?.Category || ''} ${product.specs?.Silhouette || ''} ${product.description || ''}`.toLowerCase();
    const cat = (product.category || '').toLowerCase();

    if (cat === 'fashion') {
      if (/\bskirt\b/.test(sub)) {
        return {
          supported: true,
          workflow: 'garment_transfer',
          label: 'Skirt AI Garment Transfer',
          garmentCategory: 'lower_body',
          fullBodyRequired: true,
          needsLandmark: 'lower_body',
          guidance: 'Upload a full-body photograph with hips and legs clearly visible.',
        };
      }
      if (/trouser|pant|jean|chino/.test(sub)) {
        return {
          supported: true,
          workflow: 'garment_transfer',
          label: 'Trousers AI Garment Transfer',
          garmentCategory: 'lower_body',
          fullBodyRequired: true,
          needsLandmark: 'lower_body',
          guidance: 'Upload a clear full-body photo showing waist, hips, knees, and ankles.',
        };
      }
      if (/sneaker|shoe|footwear|boot|loafer/.test(sub)) {
        return {
          supported: true,
          workflow: 'footwear_tryon',
          label: 'Footwear Foot-Position Try-On',
          garmentCategory: 'shoes',
          fullBodyRequired: true,
          needsLandmark: 'ankles',
          guidance: 'Upload a full-body or lower-leg photo where feet and ankles are clearly visible on level ground.',
        };
      }
      if (/\b(gown|kurta|traditional|tunic)\b|\bdress\b(?!\s+shirt)/.test(sub)) {
        const isTrad = /kurta|traditional|ethnic/.test(sub);
        return {
          supported: true,
          workflow: 'garment_transfer',
          label: isTrad ? 'Traditional Clothing AI Try-On' : 'Dress AI Garment Transfer',
          garmentCategory: 'dresses',
          fullBodyRequired: true,
          needsLandmark: 'full_body',
          guidance: 'Upload a clear head-to-knee or full-body front-facing photograph for best dress/traditional drape transfer.',
        };
      }
      // Shirts, T-shirts, Jackets, Blazers, Coats, Sweaters, Tops
      const topType = /t-shirt|tee|crewneck/.test(sub)
        ? 'T-Shirt'
        : /jacket|denim/.test(sub)
          ? 'Jacket'
          : /coat|parka|trench/.test(sub)
            ? 'Coat / Outerwear'
            : /blazer|tailoring/.test(sub)
              ? 'Blazer'
              : /sweater|knit/.test(sub)
                ? 'Knit Top / Sweater'
                : 'Shirt / Top';
      return {
        supported: true,
        workflow: 'garment_transfer',
        label: `${topType} AI Garment Transfer`,
        garmentCategory: 'upper_body',
        fullBodyRequired: false,
        needsLandmark: 'upper_body',
        guidance: `Upload a clear front-facing upper-body or full-body photo with shoulders and waist unobstructed for ${topType.toLowerCase()} transfer.`,
      };
    }

    if (cat === 'accessories') {
      if (/aviator|sunglass|eyewear|glass/.test(sub)) {
        return {
          supported: true,
          workflow: 'face_landmark',
          label: 'Sunglasses Face-Landmark Try-On',
          garmentCategory: 'sunglasses',
          fullBodyRequired: false,
          needsLandmark: 'face',
          guidance: 'Use a straight-on well-lit face portrait with eyes clearly visible.',
        };
      }
      if (/watch|chronograph|timepiece/.test(sub)) {
        return {
          supported: true,
          workflow: 'wrist_landmark',
          label: 'Watch Wrist-Position Try-On',
          garmentCategory: 'watches',
          fullBodyRequired: false,
          needsLandmark: 'wrists',
          guidance: 'Upload a wrist/forearm or half-body portrait showing your wrist clearly.',
        };
      }
      return {
        supported: true,
        workflow: 'accessory_landmark',
        label: 'Accessory Fit Preview',
        garmentCategory: 'accessories',
        fullBodyRequired: false,
        needsLandmark: 'upper_body',
        guidance: 'Upload a clear portrait or outfit photo to preview bag/accessory proportions.',
      };
    }

    if (cat === 'electronics') {
      if (/smartwatch|watch|wearable/.test(sub)) {
        return {
          supported: true,
          workflow: 'wrist_landmark',
          label: 'Smartwatch Wrist-Position Try-On',
          garmentCategory: 'watches',
          fullBodyRequired: false,
          needsLandmark: 'wrists',
          guidance: 'Upload a photo with your wrist clearly visible.',
        };
      }
      if (/headphone|audio|ear/.test(sub)) {
        return {
          supported: true,
          workflow: 'face_landmark',
          label: 'Headphones Head/Face Try-On',
          garmentCategory: 'headphones',
          fullBodyRequired: false,
          needsLandmark: 'face',
          guidance: 'Upload a front-facing portrait so head & ears align accurately.',
        };
      }
    }

    if (cat === 'sports' && /helmet/.test(sub)) {
      return {
        supported: true,
        workflow: 'face_landmark',
        label: 'Cycling Helmet Head Try-On',
        garmentCategory: 'helmet',
        fullBodyRequired: false,
        needsLandmark: 'face',
        guidance: 'Upload a front-facing head/shoulders photo.',
      };
    }

    return {
      supported: false,
      workflow: 'unsupported',
      label: `${product.category} — AI Clothing Try-On Not Applicable`,
      garmentCategory: 'unsupported',
      fullBodyRequired: false,
      needsLandmark: 'none',
      guidance: `Products in "${product.category}" (${product.specs?.Category || product.name}) do not support human garment/wearable AI try-on. Use the Basic Reference Preview mode for scale checks or switch to a supported clothing/accessory item.`,
    };
  }

  function resizeToWorkingCanvas(img, cropZoom = 1, cropOffsetY = 0) {
    const natW = img.naturalWidth || img.width || 640;
    const natH = img.naturalHeight || img.height || 640;
    const scale = Math.min(1, MAX_WORKING_DIM / Math.max(natW, natH));
    const outW = Math.max(1, Math.round(natW * scale));
    const outH = Math.max(1, Math.round(natH * scale));

    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);

    const z = Math.max(1, Math.min(2, Number(cropZoom) || 1));
    const srcW = natW / z;
    const srcH = natH / z;
    const maxOffsetPx = Math.max(0, (natH - srcH) / 2);
    const sy = Math.max(0, Math.min(natH - srcH, (natH - srcH) / 2 + (Number(cropOffsetY) || 0) * maxOffsetPx));
    const sx = (natW - srcW) / 2;

    ctx.drawImage(img, sx, sy, srcW, srcH, 0, 0, outW, outH);
    return c;
  }

  function analyzeImageQuality(canvas, img) {
    const natW = img.naturalWidth || canvas.width;
    const natH = img.naturalHeight || canvas.height;
    const warnings = [];
    const errors = [];

    if (natW < 250 || natH < 250) {
      errors.push(`Image resolution (${natW}×${natH}px) is too low. Upload at least 480×480px for reliable processing.`);
    } else if (natW < 480 || natH < 480) {
      warnings.push(`Low resolution (${natW}×${natH}px). At least 640×640px is recommended.`);
    }

    // Downsample to 96x96 to compute real luminance & Laplacian sharpness quickly
    let meanLuma = 128;
    let sharpness = 35;
    try {
      const probe = document.createElement('canvas');
      probe.width = 96;
      probe.height = 96;
      const pctx = probe.getContext('2d');
      pctx.drawImage(canvas, 0, 0, 96, 96);
      const data = pctx.getImageData(0, 0, 96, 96).data;
      let sumL = 0;
      const gray = new Float32Array(96 * 96);
      for (let i = 0, px = 0; i < data.length; i += 4, px++) {
        const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        gray[px] = y;
        sumL += y;
      }
      meanLuma = sumL / (96 * 96);
      if (meanLuma < 28) warnings.push('Photograph appears very dark. Brighter front lighting improves try-on alignment.');
      if (meanLuma > 238) warnings.push('Photograph appears overexposed. Avoid harsh backlight.');

      let lapSum = 0;
      let cnt = 0;
      for (let r = 1; r < 95; r++) {
        for (let col = 1; col < 95; col++) {
          const idx = r * 96 + col;
          const lap = Math.abs(4 * gray[idx] - gray[idx - 1] - gray[idx + 1] - gray[idx - 96] - gray[idx + 96]);
          lapSum += lap;
          cnt++;
        }
      }
      sharpness = cnt > 0 ? lapSum / cnt : 25;
      if (sharpness < 4.5) {
        warnings.push('Image looks blurry or flat. Upload a sharper photograph for clear garment boundaries.');
      }
    } catch {
      // Ignore pixel check fallback
    }

    return {
      width: natW,
      height: natH,
      meanLuma: Math.round(meanLuma),
      sharpness: Number(sharpness.toFixed(1)),
      warnings,
      errors,
    };
  }

  async function ensurePoseLandmarker() {
    if (poseLandmarkerInstance) return poseLandmarkerInstance;
    if (poseLandmarkerPromise) return poseLandmarkerPromise;

    poseLandmarkerPromise = (async () => {
      try {
        studioState.poseStatus = 'loading';
        const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
        const { FilesetResolver, PoseLandmarker } = vision;
        const fileset = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        poseLandmarkerInstance = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          numPoses: 1,
        });
        studioState.poseStatus = 'ready';
        return poseLandmarkerInstance;
      } catch (err) {
        studioState.poseStatus = 'unavailable';
        studioState.poseMessage = 'Pose landmark model unavailable in offline/restricted network; server AI model or manual alignment applies.';
        return null;
      }
    })();

    return poseLandmarkerPromise;
  }

  async function runPoseLandmarkCheck(canvas, cls) {
    const detector = await ensurePoseLandmarker();
    if (!detector) {
      return { detected: false, available: false, named: null, validationErrors: [], validationWarnings: [] };
    }
    try {
      const res = detector.detect(canvas);
      const raw = res?.landmarks?.[0];
      if (!raw || raw.length < 29) {
        return {
          detected: false,
          available: true,
          named: null,
          validationErrors: ['No person detected in photograph. Please upload a clear portrait or full-body photo.'],
          validationWarnings: [],
        };
      }
      const mid = (a, b) => ({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        visibility: Math.min(a.visibility ?? 0.5, b.visibility ?? 0.5),
      });
      const named = {
        face: raw[0],
        leftShoulder: raw[11],
        rightShoulder: raw[12],
        neck: mid(raw[11], raw[12]),
        leftElbow: raw[13],
        rightElbow: raw[14],
        leftWrist: raw[15],
        rightWrist: raw[16],
        leftHip: raw[23],
        rightHip: raw[24],
        leftKnee: raw[25],
        rightKnee: raw[26],
        leftAnkle: raw[27],
        rightAnkle: raw[28],
      };

      const validationErrors = [];
      const validationWarnings = [];

      const shoulderVis = Math.max(named.leftShoulder.visibility ?? 0, named.rightShoulder.visibility ?? 0);
      const hipVis = Math.max(named.leftHip.visibility ?? 0, named.rightHip.visibility ?? 0);
      const ankleVis = Math.max(named.leftAnkle.visibility ?? 0, named.rightAnkle.visibility ?? 0);

      if (cls.fullBodyRequired && (hipVis < 0.35 || ankleVis < 0.25)) {
        validationWarnings.push('Full body (hips to ankles) is partially cropped. Upload a head-to-toe photograph for accurate full-length fit.');
      } else if (cls.needsLandmark === 'upper_body' && shoulderVis < 0.4) {
        validationWarnings.push('Shoulders are partially obscured or low-confidence. Face the camera straight-on.');
      } else if (cls.needsLandmark === 'wrists' && Math.max(named.leftWrist.visibility ?? 0, named.rightWrist.visibility ?? 0) < 0.35) {
        validationWarnings.push('Wrist landmark confidence is low. Hold your wrist clearly in view.');
      }

      return {
        detected: true,
        available: true,
        named,
        validationErrors,
        validationWarnings,
      };
    } catch {
      return { detected: false, available: false, named: null, validationErrors: [], validationWarnings: [] };
    }
  }

  function processGarmentAsset(imgSrc) {
    return new Promise((resolve) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        try {
          const w = Math.min(768, im.naturalWidth || 640);
          const h = Math.min(768, im.naturalHeight || 640);
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(im, 0, 0, w, h);

          // Produce garment foreground mask preserving original garment colors untouched
          const maskCanvas = document.createElement('canvas');
          maskCanvas.width = w;
          maskCanvas.height = h;
          const mctx = maskCanvas.getContext('2d');
          mctx.drawImage(im, 0, 0, w, h);
          const md = mctx.getImageData(0, 0, w, h);
          const d = md.data;
          for (let i = 0; i < d.length; i += 4) {
            const minC = Math.min(d[i], d[i + 1], d[i + 2]);
            const sat = Math.max(d[i], d[i + 1], d[i + 2]) - minC;
            const isBg = minC >= 238 && sat <= 16;
            d[i] = isBg ? 0 : 255;
            d[i + 1] = isBg ? 0 : 255;
            d[i + 2] = isBg ? 0 : 255;
            d[i + 3] = 255;
          }
          mctx.putImageData(md, 0, 0);

          resolve({
            valid: true,
            garmentDataUrl: c.toDataURL('image/png'),
            garmentMaskUrl: maskCanvas.toDataURL('image/png'),
            cutoutPreviewCanvas: buildCutoutCanvas(im),
          });
        } catch {
          resolve({ valid: true, garmentDataUrl: imgSrc, garmentMaskUrl: null, cutoutPreviewCanvas: null });
        }
      };
      im.onerror = () => resolve({ valid: false, garmentDataUrl: null, garmentMaskUrl: null, cutoutPreviewCanvas: null });
      im.src = imgSrc;
    });
  }

  function buildCutoutCanvas(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || 400;
    c.height = img.naturalHeight || 400;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    try {
      const id = ctx.getImageData(0, 0, c.width, c.height);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const minC = Math.min(d[i], d[i + 1], d[i + 2]);
        const sat = Math.max(d[i], d[i + 1], d[i + 2]) - minC;
        if (minC >= 238 && sat <= 18) d[i + 3] = 0;
        else if (minC >= 220 && sat <= 22) d[i + 3] = Math.round(((242 - minC) / 22) * 210);
      }
      ctx.putImageData(id, 0, 0);
    } catch {
      // safe fallback
    }
    return c;
  }

  async function runVirtualTryOnAI({ cfg, payload, onStage, signal }) {
    onStage(3); // Stage 4: Generating virtual try-on
    const timer = setTimeout(() => {
      studioState.abortCtrl?.abort(new Error('Request timed out'));
    }, cfg.timeoutMs);

    try {
      const bodyPayload =
        cfg.adapterType === 'gradio_vton'
          ? {
              data: [
                { background: payload.personImage, layers: [], composite: null },
                payload.garmentImage,
                `${payload.garmentType} (${payload.garmentCategory})`,
                true,
                true,
              ],
            }
          : payload;

      const resp = await fetch(cfg.endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
        signal,
      });

      if (!resp.ok) {
        const errTxt = await resp.text().catch(() => '');
        throw new Error(`AI provider returned HTTP ${resp.status}${errTxt ? `: ${errTxt.slice(0, 120)}` : ''}`);
      }

      onStage(4); // Stage 5: Preparing final preview
      const json = await resp.json();
      const candidate =
        json?.resultImage ||
        json?.generatedImage ||
        json?.imageUrl ||
        json?.output?.image ||
        (Array.isArray(json?.output) ? json.output[0] : typeof json?.output === 'string' ? json.output : null) ||
        (Array.isArray(json?.data) ? (json.data[0]?.url || json.data[0]) : null);

      if (!candidate || typeof candidate !== 'string') {
        throw new Error('AI provider response did not contain a valid generated image URL or data URI.');
      }

      // Verify image actually decodes cleanly
      await new Promise((res, rej) => {
        const probe = new Image();
        probe.crossOrigin = 'anonymous';
        probe.onload = () => (probe.naturalWidth > 0 ? res() : rej(new Error('Returned image has zero dimensions.')));
        probe.onerror = () => rej(new Error('Failed to load generated try-on image from provider.'));
        probe.src = candidate;
      });

      return candidate;
    } finally {
      clearTimeout(timer);
    }
  }

  function getCurrentVariantSignature() {
    return `${studioState.productId}::${JSON.stringify(studioState.selectedVariant)}::${studioState.garmentImageIdx}`;
  }

  function releaseMediaResources() {
    if (studioState.abortCtrl) {
      try {
        studioState.abortCtrl.abort();
      } catch {
        // ignore
      }
      studioState.abortCtrl = null;
    }
    if (studioState.cameraStream) {
      studioState.cameraStream.getTracks().forEach((t) => t.stop());
      studioState.cameraStream = null;
    }
    if (studioState.personObjectUrl) {
      try {
        URL.revokeObjectURL(studioState.personObjectUrl);
      } catch {
        // ignore
      }
      studioState.personObjectUrl = null;
    }
  }

  function clearUploadedPhoto() {
    releaseMediaResources();
    studioState.personDataUrl = null;
    studioState.personMeta = null;
    studioState.landmarks = null;
    studioState.generatedDataUrl = null;
    studioState.generatedSignature = null;
    studioState.aiStatus = 'idle';
    studioState.aiError = '';
  }

  function renderStudioModal() {
    const product = SS.storage.getProducts().find((p) => p.id === studioState.productId);
    if (!product) return;

    const { escapeHTML, formatCurrency, openModal, closeModal, safeImageSrc, getImgFallbackAttr, getProductVariantPricing } = SS.utils;
    const cfg = loadProviderConfig();
    const isProviderConfigured = Boolean(cfg.endpointUrl && /^https?:\/\/|^\/|^data:/i.test(cfg.endpointUrl));
    const cls = classifyProductTryOn(product);
    const pricing = getProductVariantPricing(product, studioState.selectedVariant);
    const alts = product.imageAlts || [];
    const curSig = getCurrentVariantSignature();
    const isStale = Boolean(studioState.generatedDataUrl && studioState.generatedSignature && studioState.generatedSignature !== curSig);
    const hasValidGenerated = Boolean(studioState.generatedDataUrl && !isStale);

    const switchableProducts = SS.storage
      .getProducts()
      .filter((p) => p.id !== product.id && classifyProductTryOn(p).supported)
      .slice(0, 6);

    const statusBadge = !cls.supported
      ? `<span class="px-2.5 py-1 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[11px] font-bold">Unsupported Category for AI Clothing Try-On</span>`
      : isProviderConfigured
        ? `<span class="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">AI Provider Configured (${escapeHTML(cls.label)})</span>`
        : `<span class="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[11px] font-bold">AI try-on service not configured</span>`;

    openModal(`
      <div id="vto-studio-root" class="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${studioState.isFullscreen ? 'min-h-screen' : ''}">
        <!-- Studio Top Bar -->
        <div class="bg-[#0F172A] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div class="flex flex-wrap items-center gap-3 min-w-0">
            <span class="px-2.5 py-0.5 rounded-full bg-indigo-600 text-[11px] font-extrabold uppercase tracking-wider">AI Virtual Try-On Studio</span>
            <h2 class="text-base sm:text-lg font-extrabold truncate">${escapeHTML(product.name)}</h2>
            ${statusBadge}
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="vto-provider-config-btn" class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition">⚙ AI Provider Settings</button>
            <button type="button" id="vto-close-btn" aria-label="Close studio" class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-xs font-bold transition">✕ Close</button>
          </div>
        </div>

        <!-- Collapsible Serverless Proxy Configuration Drawer -->
        <div id="vto-provider-panel" class="hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-4">
          <div class="max-w-5xl mx-auto space-y-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="text-sm font-extrabold">External Virtual Try-On AI Provider / Serverless Proxy</h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  Security notice: Never put private API keys in browser JS. Point to a secure backend or serverless proxy (IDM-VTON, FASHN, Kolors, or Replicate proxy) that appends credentials server-side.
                </p>
              </div>
              <button type="button" id="vto-provider-clear-cfg" class="text-xs font-bold text-rose-600 hover:underline">Reset to Unconfigured</button>
            </div>
            <form id="vto-provider-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div class="md:col-span-6">
                <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Serverless Proxy Endpoint URL</label>
                <input id="vto-cfg-url" type="url" placeholder="https://your-vton-proxy.workers.dev/tryon" value="${escapeHTML(cfg.endpointUrl)}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"/>
              </div>
              <div class="md:col-span-3">
                <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Payload Adapter</label>
                <select id="vto-cfg-adapter" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-semibold">
                  <option value="rest_json" ${cfg.adapterType === 'rest_json' ? 'selected' : ''}>REST JSON Proxy (IDM-VTON / FASHN)</option>
                  <option value="gradio_vton" ${cfg.adapterType === 'gradio_vton' ? 'selected' : ''}>Gradio Space API Proxy</option>
                </select>
              </div>
              <div class="md:col-span-3 flex gap-2">
                <button type="submit" class="flex-1 py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition">Save Provider</button>
              </div>
            </form>
          </div>
        </div>

        <!-- 3-PANEL COMMERCIAL STUDIO GRID (Vertical Stack on Mobile) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6 items-start">

          <!-- LEFT PANEL: Photo Input, Camera, Garment View, Color/Size & Pose Diagnostics -->
          <div class="lg:col-span-3 space-y-4">
            <!-- Step 1: Person Photograph -->
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">1. Your Photograph</h3>
                ${studioState.personDataUrl ? `<button type="button" id="vto-clear-photo" class="text-[11px] font-bold text-rose-600 hover:underline">Clear Photo</button>` : ''}
              </div>

              <div class="grid grid-cols-2 gap-2">
                <label class="text-center px-3 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold cursor-pointer transition">
                  Upload Photo
                  <input id="vto-upload-input" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" class="hidden"/>
                </label>
                <button type="button" id="vto-camera-open" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-600 text-xs font-bold transition">Live Camera</button>
              </div>

              <!-- Live Camera Stage (inactive unless explicitly started) -->
              <div id="vto-cam-box" class="hidden space-y-2 pt-1">
                <video id="vto-cam-video" autoplay playsinline class="w-full rounded-xl bg-slate-900 aspect-[3/4] object-cover"></video>
                <div class="flex gap-2">
                  <button type="button" id="vto-cam-capture" class="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Capture Photo</button>
                  <button type="button" id="vto-cam-stop" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">Stop</button>
                </div>
              </div>
              <div id="vto-cam-error" class="hidden text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl"></div>

              <p class="text-[11px] text-slate-500 leading-relaxed">
                Accepts JPG, JPEG, PNG, WEBP. ${escapeHTML(cls.guidance)}
              </p>

              ${
                studioState.personDataUrl
                  ? `<div class="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div class="flex justify-between text-[11px] font-bold text-slate-500"><span>Crop / Zoom</span><span>${Math.round(studioState.cropZoom * 100)}%</span></div>
                      <input id="vto-crop-zoom" type="range" min="100" max="180" value="${Math.round(studioState.cropZoom * 100)}" class="w-full accent-indigo-600"/>
                      <div class="flex justify-between text-[11px] font-bold text-slate-500"><span>Vertical Position</span><span>${Math.round(studioState.cropOffsetY * 100)}%</span></div>
                      <input id="vto-crop-y" type="range" min="-100" max="100" value="${Math.round(studioState.cropOffsetY * 100)}" class="w-full accent-indigo-600"/>
                    </div>`
                  : ''
              }

              ${
                studioState.personMeta
                  ? `<div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-[11px] space-y-1">
                      <div class="font-bold">Input Quality: ${studioState.personMeta.width}×${studioState.personMeta.height}px • Sharpness ${studioState.personMeta.sharpness}</div>
                      ${studioState.personMeta.errors.map((e) => `<div class="text-rose-600 font-semibold">⚠ ${escapeHTML(e)}</div>`).join('')}
                      ${studioState.personMeta.warnings.map((w) => `<div class="text-amber-600 dark:text-amber-400">• ${escapeHTML(w)}</div>`).join('')}
                      <div class="text-slate-500">
                        Pose Landmarks: ${
                          studioState.landmarks
                            ? '<strong class="text-emerald-600">Detected (Shoulders/Hips/Limbs)</strong>'
                            : studioState.poseStatus === 'unavailable'
                              ? 'Unavailable (Offline / No WebGL)'
                              : studioState.poseStatus === 'loading'
                                ? 'Initializing detector...'
                                : 'None detected in frame'
                        }
                      </div>
                      ${studioState.landmarks ? `<label class="inline-flex items-center gap-1.5 font-semibold cursor-pointer pt-1"><input id="vto-toggle-landmarks" type="checkbox" ${studioState.showLandmarks ? 'checked' : ''} class="accent-indigo-600"/><span>Show Detected Landmarks</span></label>` : ''}
                    </div>`
                  : ''
              }

              <!-- Privacy & Explicit Upload Consent -->
              <div class="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 text-[11px] space-y-1.5">
                <div class="font-bold text-indigo-900 dark:text-indigo-200">Privacy &amp; Security Guarantee</div>
                <p class="text-slate-600 dark:text-slate-300">
                  Your photograph stays only in browser memory and is never saved to LocalStorage. ${
                    isProviderConfigured
                      ? 'Images are only transmitted to your configured endpoint after you check consent below.'
                      : 'No external transmission occurs while unconfigured.'
                  }
                </p>
                <label class="flex items-start gap-2 font-semibold text-slate-800 dark:text-slate-100 cursor-pointer pt-0.5">
                  <input id="vto-consent-check" type="checkbox" ${studioState.consentGiven ? 'checked' : ''} class="mt-0.5 accent-blue-600"/>
                  <span>I consent to process my photo for this virtual try-on session.</span>
                </label>
              </div>
            </div>

            <!-- Step 2: Selected Garment & Variant Controls -->
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
              <div class="text-xs font-extrabold uppercase tracking-wider text-slate-500">2. Garment &amp; Category</div>
              <div class="text-xs font-bold text-indigo-600 dark:text-indigo-400">${escapeHTML(cls.label)}</div>

              <!-- Multi-Image Garment View Selector -->
              <div>
                <div class="text-[11px] font-bold text-slate-500 mb-1.5">Select Garment View</div>
                <div class="grid grid-cols-3 gap-2">
                  ${product.images
                    .map(
                      (img, i) => `
                    <button type="button" data-vto-garment-idx="${i}" class="p-1.5 rounded-xl border ${i === studioState.garmentImageIdx ? 'border-blue-600 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-slate-700'} bg-slate-50 dark:bg-slate-800 flex items-center justify-center h-14">
                      <img src="${escapeHTML(safeImageSrc(img))}" alt="${escapeHTML(alts[i] || product.name)}" ${getImgFallbackAttr()} class="max-h-10 object-contain"/>
                    </button>`
                    )
                    .join('')}
                </div>
              </div>

              ${(product.variants || [])
                .map(
                  (grp) => `
                <div>
                  <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">${escapeHTML(grp.name)}</label>
                  <div class="flex flex-wrap gap-1.5">
                    ${(grp.options || [])
                      .map((opt) => {
                        const lbl = typeof opt === 'string' ? opt : opt.label;
                        const sw = typeof opt === 'object' ? opt.swatch : null;
                        const active = studioState.selectedVariant[grp.name] === lbl;
                        return `
                          <button type="button" data-vto-var-group="${escapeHTML(grp.name)}" data-vto-var-val="${escapeHTML(lbl)}" class="px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 ${active ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300' : 'border-slate-200 dark:border-slate-700'}">
                            ${sw ? `<span class="w-3 h-3 rounded-full border border-slate-300" style="background:${escapeHTML(sw)}"></span>` : ''}
                            <span>${escapeHTML(lbl)}</span>
                          </button>`;
                      })
                      .join('')}
                  </div>
                </div>`
                )
                .join('')}

              ${
                cls.supported
                  ? `<div class="space-y-2 pt-2">
                      <button type="button" id="vto-generate-btn" class="w-full py-3 rounded-xl font-bold text-xs sm:text-sm ${
                        isProviderConfigured
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300'
                      } transition">
                        ${isProviderConfigured ? '✨ Generate Realistic AI Try-On' : 'Configure AI Provider to Generate'}
                      </button>
                      <button type="button" id="vto-toggle-manual-btn" class="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                        ${studioState.mode === 'manual_preview' ? 'Switch to AI Result View' : 'Basic Manual Preview (Non-AI)'}
                      </button>
                    </div>`
                  : `<button type="button" id="vto-toggle-manual-btn" class="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                      ${studioState.mode === 'manual_preview' ? 'Hide Reference Preview' : 'Open Basic Reference Preview (Non-AI)'}
                    </button>`
              }
            </div>
          </div>

          <!-- CENTER PANEL: Large Generated Try-On View, Before/After Slider, Zoom & Processing Stages -->
          <div class="lg:col-span-6 space-y-4">
            ${
              !isProviderConfigured && cls.supported
                ? `<div id="vto-unconfigured-banner" class="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                    <div class="font-extrabold">AI try-on service not configured</div>
                    <p>This pure-frontend demo cannot store private AI credentials safely. Click <strong>AI Provider Settings</strong> above to connect your serverless VTON proxy endpoint (IDM-VTON / FASHN / Kolors) for authentic clothing transfer, or switch explicitly to <strong>Basic Manual Preview (Non-AI)</strong>.</p>
                  </div>`
                : ''
            }

            ${
              isStale
                ? `<div id="vto-stale-banner" class="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-200 font-semibold flex items-center justify-between gap-2">
                    <span>Garment variant or view changed — a new AI generation is required to reflect your current selection.</span>
                    <button type="button" id="vto-regen-stale-btn" class="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold shrink-0">Regenerate</button>
                  </div>`
                : ''
            }

            ${
              studioState.aiStatus === 'error'
                ? `<div id="vto-error-banner" class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div class="font-extrabold">AI Generation Failed</div>
                      <div>${escapeHTML(studioState.aiError || 'Unable to reach AI try-on provider.')}</div>
                    </div>
                    <button type="button" id="vto-retry-btn" class="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">Retry</button>
                  </div>`
                : ''
            }

            <!-- Main Preview Stage -->
            <div class="relative bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden min-h-[460px] sm:min-h-[540px] flex flex-col justify-between p-4">
              <!-- Toolbar -->
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
                <div class="font-bold text-slate-600 dark:text-slate-300">
                  ${
                    studioState.mode === 'manual_preview'
                      ? '<span class="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[11px] font-bold">Basic Manual Preview (Not AI Transfer)</span>'
                      : hasValidGenerated
                        ? '<span class="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 text-[11px] font-bold">AI Try-On Before / After</span>'
                        : '<span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">Original Photo &amp; Pose Stage</span>'
                  }
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" data-vto-zoom="100" class="px-2.5 py-1 rounded-lg border ${studioState.zoomPct === 100 ? 'border-blue-600 text-blue-600 font-bold' : 'border-slate-200 dark:border-slate-700'}">1× </button>
                  <button type="button" data-vto-zoom="150" class="px-2.5 py-1 rounded-lg border ${studioState.zoomPct === 150 ? 'border-blue-600 text-blue-600 font-bold' : 'border-slate-200 dark:border-slate-700'}">1.5×</button>
                  <button type="button" data-vto-zoom="200" class="px-2.5 py-1 rounded-lg border ${studioState.zoomPct === 200 ? 'border-blue-600 text-blue-600 font-bold' : 'border-slate-200 dark:border-slate-700'}">2×</button>
                  <button type="button" id="vto-fullscreen-btn" class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold">Fullscreen</button>
                  <button type="button" id="vto-reset-preview" class="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold">Reset</button>
                </div>
              </div>

              <!-- Stage Area -->
              <div class="relative flex-1 flex items-center justify-center overflow-auto py-4">
                ${
                  studioState.aiStatus === 'loading'
                    ? `<div id="vto-loading-stage" class="text-center space-y-5 max-w-md mx-auto py-10">
                        <div class="w-12 h-12 mx-auto rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" aria-label="Processing virtual try-on"></div>
                        <div class="space-y-2 text-left">
                          ${TRYON_STAGES.map(
                            (stLabel, idx) => `
                            <div class="flex items-center gap-2.5 text-xs sm:text-sm ${idx === studioState.aiStageIdx ? 'font-extrabold text-indigo-600 dark:text-indigo-400' : idx < studioState.aiStageIdx ? 'text-emerald-600 font-semibold' : 'text-slate-400'}">
                              <span>${idx < studioState.aiStageIdx ? '✓' : idx === studioState.aiStageIdx ? '●' : '○'}</span>
                              <span>${idx + 1}. ${escapeHTML(stLabel)}</span>
                            </div>`
                          ).join('')}
                        </div>
                        <button type="button" id="vto-cancel-btn" class="px-5 py-2 rounded-xl border border-rose-300 text-rose-600 text-xs font-bold hover:bg-rose-50 transition">Cancel Processing</button>
                      </div>`
                    : studioState.mode === 'manual_preview'
                      ? `<div class="w-full space-y-3">
                          <canvas id="vto-manual-canvas" width="720" height="520" class="w-full max-h-[460px] object-contain mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 cursor-grab active:cursor-grabbing"></canvas>
                          <div class="grid grid-cols-3 gap-3 text-[11px] px-2">
                            <div><span class="font-bold">Scale</span><input id="vto-m-scale" type="range" min="15" max="115" value="${Math.round(studioState.manual.scale * 100)}" class="w-full accent-blue-600"/></div>
                            <div><span class="font-bold">Rotate</span><input id="vto-m-rot" type="range" min="-45" max="45" value="${studioState.manual.rot}" class="w-full accent-blue-600"/></div>
                            <div><span class="font-bold">Opacity</span><input id="vto-m-op" type="range" min="35" max="100" value="${Math.round(studioState.manual.opacity * 100)}" class="w-full accent-blue-600"/></div>
                          </div>
                        </div>`
                      : hasValidGenerated
                        ? `<div id="vto-compare-box" class="relative w-full max-w-[540px] aspect-[3/4] mx-auto rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 select-none" style="transform:scale(${studioState.zoomPct / 100});transform-origin:center;">
                            <img id="vto-after-img" src="${escapeHTML(studioState.generatedDataUrl)}" alt="AI Generated Virtual Try-On" class="absolute inset-0 w-full h-full object-contain bg-slate-100 dark:bg-slate-800"/>
                            <div id="vto-before-clip" class="absolute inset-0 overflow-hidden" style="clip-path:inset(0 ${100 - studioState.sliderPct}% 0 0);">
                              <img id="vto-before-img" src="${escapeHTML(studioState.personDataUrl)}" alt="Original Uploaded Photograph" class="w-full h-full object-contain bg-slate-100 dark:bg-slate-800"/>
                            </div>
                            <div id="vto-slider-line" class="absolute top-0 bottom-0 w-0.5 bg-white shadow-xl pointer-events-none" style="left:${studioState.sliderPct}%;">
                              <div class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-lg">↔</div>
                            </div>
                            <span class="absolute top-3 left-3 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-bold">Original</span>
                            <span class="absolute top-3 right-3 px-2 py-0.5 rounded bg-indigo-600/90 text-white text-[10px] font-bold">AI Try-On</span>
                          </div>`
                        : studioState.personDataUrl
                          ? `<div style="transform:scale(${studioState.zoomPct / 100});transform-origin:center;" class="relative max-w-[520px] mx-auto">
                              <canvas id="vto-person-canvas" class="max-h-[440px] w-auto mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"></canvas>
                            </div>`
                          : `<div class="text-center max-w-md mx-auto py-14 space-y-3">
                              <div class="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center font-extrabold text-2xl">✨</div>
                              <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">Upload Your Photograph or Capture via Camera</h3>
                              <p class="text-xs sm:text-sm text-slate-500">Your original photograph stays unchanged in memory so you can compare Before &amp; After cleanly once generated.</p>
                            </div>`
                }
              </div>

              <!-- Before/After Slider + Download Action Row -->
              ${
                hasValidGenerated
                  ? `<div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      <div class="flex items-center gap-3 text-xs">
                        <span class="font-bold text-slate-500">Original</span>
                        <input id="vto-compare-range" type="range" min="0" max="100" value="${studioState.sliderPct}" aria-label="Before and after comparison slider" class="flex-1 accent-indigo-600"/>
                        <span class="font-bold text-indigo-600">AI Result</span>
                      </div>
                      <div class="flex flex-wrap gap-2 justify-end">
                        <button type="button" id="vto-download-btn" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold">Download Generated Image ↓</button>
                      </div>
                    </div>`
                  : ''
              }
            </div>
          </div>

          <!-- RIGHT PANEL: Product Details, Colors, Sizes, Specs & Shopping CTAs -->
          <div class="lg:col-span-3 space-y-4">
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
              <div>
                <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600">${escapeHTML(product.brand)} • ${escapeHTML(product.category)}</span>
                <h3 class="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">${escapeHTML(product.name)}</h3>
                <div id="vto-live-price" class="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">${formatCurrency(pricing.unitPrice)}</div>
                <div class="text-xs font-semibold mt-1 ${product.stock > 0 ? 'text-emerald-600' : 'text-rose-600'}">
                  ${product.stock > 0 ? `In Stock (${product.stock} left)` : 'Out of Stock'}
                </div>
              </div>

              <div class="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5 text-xs">
                <div class="font-bold uppercase text-slate-400">Selected Features</div>
                <div class="font-semibold text-slate-700 dark:text-slate-200">
                  ${Object.entries(studioState.selectedVariant).map(([k, v]) => `${escapeHTML(k)}: ${escapeHTML(v)}`).join(' • ') || 'Standard Edition'}
                </div>
              </div>

              <div class="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5 text-xs">
                <div class="font-bold uppercase text-slate-400">Specifications</div>
                ${Object.entries(product.specs || {})
                  .slice(0, 4)
                  .map(([k, v]) => `<div class="flex justify-between gap-2"><span class="text-slate-500">${escapeHTML(k)}</span><span class="font-semibold text-right">${escapeHTML(v)}</span></div>`)
                  .join('')}
              </div>

              <div class="space-y-2.5 pt-2">
                <button type="button" id="vto-add-cart" ${product.stock <= 0 ? 'disabled' : ''} class="w-full py-3 rounded-xl font-bold text-sm ${product.stock > 0 ? 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white shadow' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} transition">
                  ${product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                </button>
                <button type="button" id="vto-buy-now" ${product.stock <= 0 ? 'disabled' : ''} class="w-full py-3 rounded-xl font-bold text-sm ${product.stock > 0 ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} transition">
                  Buy Now
                </button>
                <button type="button" id="vto-continue-shop" class="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  Continue Shopping
                </button>
              </div>
            </div>

            <!-- Try Another Product Quick Switcher -->
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2.5">
              <div class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Try Another Product</div>
              <div class="space-y-2 max-h-60 overflow-y-auto">
                ${switchableProducts
                  .map(
                    (sp) => `
                  <button type="button" data-vto-switch-prod="${escapeHTML(sp.id)}" class="w-full flex items-center gap-2.5 p-2 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-blue-500 text-left transition">
                    <img src="${escapeHTML(safeImageSrc(sp.images[0]))}" alt="${escapeHTML(sp.name)}" ${getImgFallbackAttr()} class="w-10 h-10 object-contain rounded-lg bg-slate-50 dark:bg-slate-800 p-0.5 shrink-0"/>
                    <div class="min-w-0 flex-1">
                      <div class="text-xs font-bold truncate">${escapeHTML(sp.name)}</div>
                      <div class="text-[11px] text-slate-500">${formatCurrency(sp.price)}</div>
                    </div>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `, studioState.isFullscreen ? 'max-w-none w-screen h-screen' : 'max-w-[1380px]');

    bindStudioEvents(product, cls);
    drawPreviewCanvases(product);
  }

  function drawPreviewCanvases(product) {
    if (studioState.mode === 'manual_preview') {
      const mc = document.getElementById('vto-manual-canvas');
      if (!mc) return;
      const ctx = mc.getContext('2d');
      const w = mc.width;
      const h = mc.height;
      ctx.clearRect(0, 0, w, h);

      const drawGarment = () => {
        const gIm = new Image();
        gIm.crossOrigin = 'anonymous';
        gIm.onload = () => {
          const drawable = studioState.manual.cutout ? buildCutoutCanvas(gIm) : gIm;
          const dim = Math.min(w, h) * studioState.manual.scale;
          const asp = gIm.naturalWidth / Math.max(1, gIm.naturalHeight);
          const dw = asp >= 1 ? dim : dim * asp;
          const dh = asp >= 1 ? dim / asp : dim;
          ctx.save();
          ctx.translate(studioState.manual.x * w, studioState.manual.y * h);
          ctx.rotate((studioState.manual.rot * Math.PI) / 180);
          ctx.globalAlpha = studioState.manual.opacity;
          ctx.drawImage(drawable, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
        };
        gIm.src = SS.utils.safeImageSrc(product.images[studioState.garmentImageIdx] || product.images[0]);
      };

      if (studioState.personDataUrl) {
        const pIm = new Image();
        pIm.onload = () => {
          const work = resizeToWorkingCanvas(pIm, studioState.cropZoom, studioState.cropOffsetY);
          const s = Math.max(w / work.width, h / work.height);
          ctx.drawImage(work, (w - work.width * s) / 2, (h - work.height * s) / 2, work.width * s, work.height * s);
          drawGarment();
        };
        pIm.src = studioState.personDataUrl;
      } else {
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#64748B';
        ctx.font = '600 14px Inter, sans-serif';
        ctx.fillText('Upload a photograph on the left panel for manual reference positioning', 120, 42);
        drawGarment();
      }
      return;
    }

    const pc = document.getElementById('vto-person-canvas');
    if (pc && studioState.personDataUrl) {
      const pIm = new Image();
      pIm.onload = () => {
        const work = resizeToWorkingCanvas(pIm, studioState.cropZoom, studioState.cropOffsetY);
        pc.width = work.width;
        pc.height = work.height;
        const ctx = pc.getContext('2d');
        ctx.drawImage(work, 0, 0);

        if (studioState.showLandmarks && studioState.landmarks) {
          ctx.fillStyle = '#2563EB';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          Object.values(studioState.landmarks).forEach((pt) => {
            if (!pt || (pt.visibility !== undefined && pt.visibility < 0.25)) return;
            ctx.beginPath();
            ctx.arc(pt.x * work.width, pt.y * work.height, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
      };
      pIm.src = studioState.personDataUrl;
    }
  }

  async function ingestPersonFileOrDataUrl(fileOrDataUrl) {
    if (!fileOrDataUrl) return;
    let dataUrl = null;
    if (typeof fileOrDataUrl === 'string') {
      dataUrl = fileOrDataUrl;
    } else {
      const file = fileOrDataUrl;
      if (!ALLOWED_MIME.has((file.type || '').toLowerCase())) {
        SS.utils.showToast('Invalid image format. Please upload JPG, JPEG, PNG, or WEBP.', 'error');
        return;
      }
      if (file.size > MAX_INPUT_BYTES) {
        SS.utils.showToast('Image file exceeds 12MB limit. Please choose a smaller photograph.', 'error');
        return;
      }
      if (studioState.personObjectUrl) {
        try {
          URL.revokeObjectURL(studioState.personObjectUrl);
        } catch {
          // ignore
        }
      }
      studioState.personObjectUrl = URL.createObjectURL(file);
      dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.readAsDataURL(file);
      });
    }

    if (!dataUrl) return;
    const probe = new Image();
    probe.onerror = () => SS.utils.showToast('Unable to read image file. Please try another photograph.', 'error');
    probe.onload = async () => {
      const resizedCanvas = resizeToWorkingCanvas(probe, studioState.cropZoom, studioState.cropOffsetY);
      studioState.personDataUrl = resizedCanvas.toDataURL('image/jpeg', 0.92);
      studioState.personMeta = analyzeImageQuality(resizedCanvas, probe);
      studioState.generatedDataUrl = null;
      studioState.generatedSignature = null;
      studioState.aiStatus = 'idle';
      studioState.aiError = '';
      renderStudioModal();

      const product = SS.storage.getProducts().find((p) => p.id === studioState.productId);
      const cls = classifyProductTryOn(product);
      const poseRes = await runPoseLandmarkCheck(resizedCanvas, cls);
      if (poseRes.detected) {
        studioState.landmarks = poseRes.named;
        studioState.showLandmarks = true;
      } else {
        studioState.landmarks = null;
      }
      if (poseRes.validationErrors.length > 0) {
        studioState.personMeta.errors.push(...poseRes.validationErrors);
      }
      if (poseRes.validationWarnings.length > 0) {
        studioState.personMeta.warnings.push(...poseRes.validationWarnings);
      }
      if (studioState.isOpen) renderStudioModal();
    };
    probe.src = dataUrl;
  }

  async function startAIGeneration(product, cls) {
    const cfg = loadProviderConfig();
    if (!cfg.endpointUrl || !/^https?:\/\/|^\/|^data:/i.test(cfg.endpointUrl)) {
      document.getElementById('vto-provider-panel')?.classList.remove('hidden');
      SS.utils.showToast('AI try-on service not configured. Add a serverless proxy URL or use Basic Manual Preview.', 'warning');
      return;
    }
    if (!cls.supported) {
      SS.utils.showToast(cls.guidance, 'warning');
      return;
    }
    if (!studioState.personDataUrl) {
      SS.utils.showToast('Please upload a photograph or capture one with your camera first.', 'warning');
      return;
    }
    if (studioState.personMeta?.errors?.length > 0) {
      SS.utils.showToast(studioState.personMeta.errors[0], 'error');
      return;
    }
    if (!studioState.consentGiven) {
      SS.utils.showToast('Please confirm photo processing consent before transmitting to the AI service.', 'warning');
      return;
    }

    studioState.mode = 'ai';
    studioState.aiStatus = 'loading';
    studioState.aiStageIdx = 0;
    studioState.aiError = '';
    studioState.abortCtrl = new AbortController();
    renderStudioModal();

    const setStage = (idx) => {
      studioState.aiStageIdx = idx;
      if (studioState.isOpen) renderStudioModal();
    };

    try {
      setStage(1); // Stage 2: Analyzing body position
      const gSrc = SS.utils.safeImageSrc(product.images[studioState.garmentImageIdx] || product.images[0]);
      setStage(2); // Stage 3: Processing selected garment
      const gAsset = await processGarmentAsset(gSrc);
      if (!gAsset.valid) throw new Error('Selected garment image failed validation.');

      const resultImg = await runVirtualTryOnAI({
        cfg,
        payload: {
          personImage: studioState.personDataUrl,
          garmentImage: gAsset.garmentDataUrl,
          garmentMask: gAsset.garmentMaskUrl,
          garmentCategory: cls.garmentCategory,
          garmentType: cls.label,
          garmentName: product.name,
          variant: { ...studioState.selectedVariant },
          landmarks: studioState.landmarks || null,
        },
        onStage: setStage,
        signal: studioState.abortCtrl.signal,
      });

      studioState.aiStatus = 'success';
      studioState.generatedDataUrl = resultImg;
      studioState.generatedSignature = getCurrentVariantSignature();
      studioState.sliderPct = 50;
      if (studioState.isOpen) renderStudioModal();
    } catch (err) {
      if (err?.name === 'AbortError' && studioState.aiStatus !== 'loading') return;
      studioState.aiStatus = 'error';
      studioState.aiError = err?.message || 'AI try-on request failed or timed out.';
      if (studioState.isOpen) renderStudioModal();
    } finally {
      studioState.abortCtrl = null;
    }
  }

  function bindStudioEvents(product, cls) {
    const closeAll = () => {
      studioState.isOpen = false;
      releaseMediaResources();
      SS.utils.closeModal();
    };

    document.getElementById('vto-close-btn')?.addEventListener('click', closeAll);
    document.getElementById('vto-continue-shop')?.addEventListener('click', closeAll);

    document.getElementById('vto-provider-config-btn')?.addEventListener('click', () => {
      document.getElementById('vto-provider-panel')?.classList.toggle('hidden');
    });

    document.getElementById('vto-provider-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = document.getElementById('vto-cfg-url')?.value.trim() || '';
      const adapterType = document.getElementById('vto-cfg-adapter')?.value || 'rest_json';
      saveProviderConfig({ endpointUrl: url, adapterType });
      SS.utils.showToast('AI Try-On provider settings saved.', 'success');
      renderStudioModal();
    });

    document.getElementById('vto-provider-clear-cfg')?.addEventListener('click', () => {
      saveProviderConfig({ endpointUrl: '', adapterType: 'rest_json' });
      SS.utils.showToast('Provider configuration cleared.', 'info');
      renderStudioModal();
    });

    document.getElementById('vto-upload-input')?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) ingestPersonFileOrDataUrl(f);
    });

    document.getElementById('vto-clear-photo')?.addEventListener('click', () => {
      clearUploadedPhoto();
      SS.utils.showToast('Uploaded photo and generated previews cleared from memory.', 'info');
      renderStudioModal();
    });

    document.getElementById('vto-consent-check')?.addEventListener('change', (e) => {
      studioState.consentGiven = Boolean(e.target.checked);
    });

    document.getElementById('vto-toggle-landmarks')?.addEventListener('change', (e) => {
      studioState.showLandmarks = Boolean(e.target.checked);
      drawPreviewCanvases(product);
    });

    document.getElementById('vto-crop-zoom')?.addEventListener('input', (e) => {
      studioState.cropZoom = Number(e.target.value) / 100;
      drawPreviewCanvases(product);
    });

    document.getElementById('vto-crop-y')?.addEventListener('input', (e) => {
      studioState.cropOffsetY = Number(e.target.value) / 100;
      drawPreviewCanvases(product);
    });

    // Live Camera Capture with explicit permission request & full track cleanup
    document.getElementById('vto-camera-open')?.addEventListener('click', async () => {
      const camBox = document.getElementById('vto-cam-box');
      const camErr = document.getElementById('vto-cam-error');
      const vid = document.getElementById('vto-cam-video');
      if (camErr) camErr.classList.add('hidden');
      if (!navigator.mediaDevices?.getUserMedia) {
        if (camErr) {
          camErr.textContent = 'Camera access is not supported in this browser. Please upload a photograph instead.';
          camErr.classList.remove('hidden');
        }
        return;
      }
      try {
        studioState.cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        if (vid && camBox) {
          vid.srcObject = studioState.cameraStream;
          camBox.classList.remove('hidden');
        }
      } catch (err) {
        if (camErr) {
          camErr.textContent = `Camera access denied or unavailable (${err?.message || 'Permission required'}). Please allow camera permissions or upload a photo.`;
          camErr.classList.remove('hidden');
        }
      }
    });

    document.getElementById('vto-cam-capture')?.addEventListener('click', () => {
      const vid = document.getElementById('vto-cam-video');
      if (!vid) return;
      const c = document.createElement('canvas');
      c.width = vid.videoWidth || 720;
      c.height = vid.videoHeight || 960;
      c.getContext('2d').drawImage(vid, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/jpeg', 0.92);
      if (studioState.cameraStream) {
        studioState.cameraStream.getTracks().forEach((t) => t.stop());
        studioState.cameraStream = null;
      }
      document.getElementById('vto-cam-box')?.classList.add('hidden');
      ingestPersonFileOrDataUrl(dataUrl);
    });

    document.getElementById('vto-cam-stop')?.addEventListener('click', () => {
      if (studioState.cameraStream) {
        studioState.cameraStream.getTracks().forEach((t) => t.stop());
        studioState.cameraStream = null;
      }
      document.getElementById('vto-cam-box')?.classList.add('hidden');
    });

    // Garment View & Variant Switching (marks stale if generated earlier)
    document.querySelectorAll('[data-vto-garment-idx]').forEach((btn) =>
      btn.addEventListener('click', () => {
        studioState.garmentImageIdx = Number(btn.dataset.vtoGarmentIdx) || 0;
        renderStudioModal();
      })
    );

    document.querySelectorAll('[data-vto-var-group]').forEach((btn) =>
      btn.addEventListener('click', () => {
        studioState.selectedVariant[btn.dataset.vtoVarGroup] = btn.dataset.vtoVarVal;
        renderStudioModal();
      })
    );

    document.getElementById('vto-generate-btn')?.addEventListener('click', () => startAIGeneration(product, cls));
    document.getElementById('vto-regen-stale-btn')?.addEventListener('click', () => startAIGeneration(product, cls));
    document.getElementById('vto-retry-btn')?.addEventListener('click', () => startAIGeneration(product, cls));
    document.getElementById('vto-cancel-btn')?.addEventListener('click', () => {
      studioState.aiStatus = 'idle';
      studioState.abortCtrl?.abort();
      renderStudioModal();
    });

    document.getElementById('vto-toggle-manual-btn')?.addEventListener('click', () => {
      studioState.mode = studioState.mode === 'manual_preview' ? 'ai' : 'manual_preview';
      renderStudioModal();
    });

    // Manual preview canvas drag & sliders
    const mc = document.getElementById('vto-manual-canvas');
    let mDrag = false;
    mc?.addEventListener('pointerdown', (e) => {
      mDrag = true;
      const r = mc.getBoundingClientRect();
      studioState.manual.x = Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / r.width));
      studioState.manual.y = Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / r.height));
      drawPreviewCanvases(product);
    });
    mc?.addEventListener('pointermove', (e) => {
      if (!mDrag) return;
      const r = mc.getBoundingClientRect();
      studioState.manual.x = Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / r.width));
      studioState.manual.y = Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / r.height));
      drawPreviewCanvases(product);
    });
    mc?.addEventListener('pointerup', () => { mDrag = false; });

    document.getElementById('vto-m-scale')?.addEventListener('input', (e) => {
      studioState.manual.scale = Number(e.target.value) / 100;
      drawPreviewCanvases(product);
    });
    document.getElementById('vto-m-rot')?.addEventListener('input', (e) => {
      studioState.manual.rot = Number(e.target.value);
      drawPreviewCanvases(product);
    });
    document.getElementById('vto-m-op')?.addEventListener('input', (e) => {
      studioState.manual.opacity = Number(e.target.value) / 100;
      drawPreviewCanvases(product);
    });

    // Center Toolbar: Zoom, Fullscreen, Reset, Before/After Slider, Download
    document.querySelectorAll('[data-vto-zoom]').forEach((btn) =>
      btn.addEventListener('click', () => {
        studioState.zoomPct = Number(btn.dataset.vtoZoom) || 100;
        renderStudioModal();
      })
    );

    document.getElementById('vto-fullscreen-btn')?.addEventListener('click', () => {
      studioState.isFullscreen = !studioState.isFullscreen;
      renderStudioModal();
    });

    document.getElementById('vto-reset-preview')?.addEventListener('click', () => {
      studioState.zoomPct = 100;
      studioState.sliderPct = 50;
      studioState.generatedDataUrl = null;
      studioState.generatedSignature = null;
      studioState.aiStatus = 'idle';
      studioState.aiError = '';
      renderStudioModal();
    });

    document.getElementById('vto-compare-range')?.addEventListener('input', (e) => {
      studioState.sliderPct = Number(e.target.value);
      const clip = document.getElementById('vto-before-clip');
      const line = document.getElementById('vto-slider-line');
      if (clip) clip.style.clipPath = `inset(0 ${100 - studioState.sliderPct}% 0 0)`;
      if (line) line.style.left = `${studioState.sliderPct}%`;
    });

    document.getElementById('vto-download-btn')?.addEventListener('click', () => {
      if (!studioState.generatedDataUrl) return;
      const a = document.createElement('a');
      a.download = `shopsphere-tryon-${product.id}.png`;
      a.href = studioState.generatedDataUrl;
      a.click();
      SS.utils.showToast('Generated try-on image downloaded.', 'success');
    });

    // Right Panel: Add to Cart, Buy Now, Switch Product
    document.getElementById('vto-add-cart')?.addEventListener('click', () => {
      if (SS.cart.addToCart(product.id, 1, { ...studioState.selectedVariant })) {
        closeAll();
        SS.cart.openCartDrawer();
      }
    });

    document.getElementById('vto-buy-now')?.addEventListener('click', () => {
      if (SS.cart.addToCart(product.id, 1, { ...studioState.selectedVariant })) {
        closeAll();
        SS.app?.navigate('checkout');
      }
    });

    document.querySelectorAll('[data-vto-switch-prod]').forEach((btn) =>
      btn.addEventListener('click', () => openVisualizer(btn.dataset.vtoSwitchProd))
    );
  }

  function openVisualizer(productId, initialVariant = null) {
    const product = SS.storage.getProducts().find((p) => p.id === productId);
    if (!product) return;
    studioState.isOpen = true;
    studioState.productId = product.id;
    studioState.garmentImageIdx = 0;
    studioState.mode = 'ai';
    studioState.aiStatus = 'idle';
    studioState.aiError = '';
    studioState.generatedDataUrl = null;
    studioState.generatedSignature = null;
    studioState.zoomPct = 100;
    studioState.sliderPct = 50;

    studioState.selectedVariant = {};
    (product.variants || []).forEach((grp) => {
      const first = (grp.options || [])[0];
      const def = typeof first === 'string' ? first : first?.label || '';
      studioState.selectedVariant[grp.name] = initialVariant?.[grp.name] || def;
    });

    renderStudioModal();
  }

  SS.visualizer = {
    openVisualizer,
    classifyProductTryOn,
    loadProviderConfig,
    saveProviderConfig,
    ingestPersonFileOrDataUrl,
    clearUploadedPhoto,
    TRYON_STAGES,
    getState: () => ({ ...studioState }),
  };
})((window.ShopSphere = window.ShopSphere || {}));
