"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./home-hero-media.module.css";

const VERTICAL = "(max-width: 900px) and (orientation: portrait)";
const VIDEO_SRC = "/videos/hero-banner.mp4";
const VIDEO_VERTICAL = "/videos/hero-banner-vertical.mp4";
const POSTER = "/images/hero-banner-poster.jpg";
const POSTER_VERTICAL = "/images/hero-banner-poster-vertical.webp";

export function HomeHeroMedia() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mostrandoVideo, setMostrandoVideo] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const vertical = window.matchMedia(VERTICAL);
    const movimientoReducido = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const caja = video.getBoundingClientRect();
    let visible = caja.bottom > 0 && caja.top < window.innerHeight;
    let reintento: number | undefined;

    video.defaultMuted = true;
    video.muted = true;

    const mostrarPortada = () => setMostrandoVideo(false);
    const mostrarVideo = () => {
      if (!visible || document.hidden || movimientoReducido.matches) {
        video.pause();
        return;
      }
      setMostrandoVideo(true);
    };

    // Corrige navegadores que eligen una fuente sin respetar la consulta.
    // También actualiza el encuadre si el usuario gira el teléfono.
    const elegirFuente = () => {
      const fuente = vertical.matches ? VIDEO_VERTICAL : VIDEO_SRC;
      const actual = video.getAttribute("src") ?? video.currentSrc;
      if (actual.endsWith(fuente)) return;
      mostrarPortada();
      video.src = fuente;
    };

    const intentar = () => {
      if (
        !visible ||
        document.hidden ||
        movimientoReducido.matches ||
        !video.paused ||
        video.error
      )
        return;
      void video.play()?.catch(() => {});
    };

    const arrancar = () => {
      window.clearTimeout(reintento);
      intentar();
      reintento = window.setTimeout(intentar, 700);
    };

    const actualizarMovimiento = () => {
      video.autoplay = !movimientoReducido.matches;
      if (movimientoReducido.matches) {
        video.pause();
        mostrarPortada();
      } else {
        arrancar();
      }
    };

    const observador = new IntersectionObserver(
      ([entrada]) => {
        visible = entrada.isIntersecting;
        if (visible) arrancar();
        else video.pause();
      },
      { threshold: 0.05 },
    );
    observador.observe(video);

    const alCambiarPestana = () => {
      if (document.hidden) video.pause();
      else arrancar();
    };

    video.addEventListener("playing", mostrarVideo);
    video.addEventListener("emptied", mostrarPortada);
    video.addEventListener("error", mostrarPortada);
    video.addEventListener("canplay", intentar);
    if (video.currentSrc) elegirFuente();
    else video.addEventListener("loadstart", elegirFuente, { once: true });
    if (!video.paused && video.currentTime > 0) mostrarVideo();

    vertical.addEventListener("change", elegirFuente);
    movimientoReducido.addEventListener("change", actualizarMovimiento);
    document.addEventListener("visibilitychange", alCambiarPestana);
    window.addEventListener("pageshow", arrancar);
    // Si el navegador exige un gesto, un toque permite retomar el video.
    window.addEventListener("click", intentar);
    actualizarMovimiento();

    return () => {
      window.clearTimeout(reintento);
      video.removeEventListener("playing", mostrarVideo);
      video.removeEventListener("emptied", mostrarPortada);
      video.removeEventListener("error", mostrarPortada);
      video.removeEventListener("canplay", intentar);
      video.removeEventListener("loadstart", elegirFuente);
      vertical.removeEventListener("change", elegirFuente);
      movimientoReducido.removeEventListener("change", actualizarMovimiento);
      document.removeEventListener("visibilitychange", alCambiarPestana);
      window.removeEventListener("pageshow", arrancar);
      window.removeEventListener("click", intentar);
      observador.disconnect();
    };
  }, []);

  return (
    <div className={styles.media} aria-hidden="true">
      <video
        ref={videoRef}
        className={styles.video}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        tabIndex={-1}
      >
        <source media={VERTICAL} src={VIDEO_VERTICAL} type="video/mp4" />
        <source src={VIDEO_SRC} type="video/mp4" />
      </video>
      <picture hidden={mostrandoVideo}>
        <source media={VERTICAL} srcSet={POSTER_VERTICAL} />
        <img
          className={styles.portada}
          src={POSTER}
          alt=""
          fetchPriority="high"
        />
      </picture>
    </div>
  );
}
