"use client";

import { useEffect, useState } from "react";

export const qualitySettings = {
  high: {
    pixelRatio: 1.75,
    antialias: true,
    shadows: true,
    contactShadows: true,
    shadowMapSize: 2048,
    dpr: [1, 1.75],
  },
  medium: {
    pixelRatio: 1.35,
    antialias: true,
    shadows: true,
    contactShadows: true,
    shadowMapSize: 1024,
    dpr: [1, 1.35],
  },
  low: {
    pixelRatio: 1,
    antialias: false,
    shadows: false,
    contactShadows: false,
    shadowMapSize: 512,
    dpr: [1, 1],
  },
};

const initialProfile = {
  ready: false,
  supported: true,
  level: "medium",
  settings: qualitySettings.medium,
  reason: "",
  capabilities: {},
};

function getWebGLContext(canvas, type) {
  try {
    return canvas.getContext(type, {
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: false,
    });
  } catch {
    return null;
  }
}

export function detectRenderingProfile() {
  if (typeof window === "undefined" || typeof document === "undefined") return initialProfile;

  const canvas = document.createElement("canvas");
  const gl2 = getWebGLContext(canvas, "webgl2");
  const gl = gl2 || getWebGLContext(canvas, "webgl") || getWebGLContext(canvas, "experimental-webgl");

  if (!gl) {
    return {
      ready: true,
      supported: false,
      level: "low",
      settings: qualitySettings.low,
      reason: "WebGL is not available on this browser.",
      capabilities: { webgl: false, webgl2: false },
    };
  }

  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";
  const touchPoints = navigator.maxTouchPoints || 0;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (platform === "MacIntel" && touchPoints > 1);
  const isMobile = touchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) < 820;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  const dpr = window.devicePixelRatio || 1;
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0;
  const maxRenderbufferSize = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 0;
  const renderer = gl.getParameter(gl.RENDERER) || "";
  const vendor = gl.getParameter(gl.VENDOR) || "";
  const hasWebP = typeof document.createElement("canvas").toDataURL === "function";
  const lowMemoryHint = navigator.deviceMemory && navigator.deviceMemory <= 4;
  const lowPerformanceDevice = reducedMotion || lowMemoryHint || maxTextureSize < 4096 || maxRenderbufferSize < 4096 || (isIOS && isMobile && dpr >= 3);

  let level = "high";
  if (!gl2 || isIOS || isMobile || maxTextureSize < 8192 || maxRenderbufferSize < 8192) level = "medium";
  if (lowPerformanceDevice) level = "low";

  return {
    ready: true,
    supported: Boolean(gl2),
    level,
    settings: qualitySettings[level],
    reason: gl2 ? "" : "WebGL 2 is not available on this browser.",
    capabilities: {
      webgl: true,
      webgl2: Boolean(gl2),
      dpr,
      touch: touchPoints > 0,
      isIOS,
      isMobile,
      reducedMotion,
      maxTextureSize,
      maxRenderbufferSize,
      renderer,
      vendor,
      hasWebP,
    },
  };
}

export function useRenderingProfile() {
  const [profile, setProfile] = useState(initialProfile);

  useEffect(() => {
    const update = () => setProfile(detectRenderingProfile());
    update();
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.addEventListener?.("change", update);
    window.addEventListener("orientationchange", update);
    window.addEventListener("resize", update);
    return () => {
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.removeEventListener?.("change", update);
      window.removeEventListener("orientationchange", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return profile;
}
