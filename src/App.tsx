/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useRef, useState } from 'react';
import { APP_CONFIG, BGM_AUDIO_SRC, MASCOT_PHOTO_SRC } from './config';
import { computePhysics, drawDataChartCanvas, drawLabScene, getActivityLabel } from './labCanvas';
import { fmtNum, getMechanicLevel, getTodayIndo, type AppState } from './utils';

function createInitialState(): AppState {
  return {
    currentStage: 0,
    unlockedStage: 0,
    completedStages: [],
    points: 0,
    stars: 0,
    fontScale: 1,
    audioEnabled: true,
    identitas: {
      nama: '',
      kelas: 'VIII-A',
      absen: '',
      tanggal: getTodayIndo(),
    },
    misi1: {
      pertanyaanSiswa: '',
      prediksiArah: '',
      hipotesis: '',
    },
    misi2: {
      activeTab: 0,
      matching: {},
      matchingChecked: false,
      quizAnswers: {},
      quizHintsUsed: {},
      quizChecked: false,
    },
    misi3: {
      aktivitas: APP_CONFIG.fisika.slider.aktivitas.defaultVal,
      massa: APP_CONFIG.fisika.slider.massa.defaultVal,
      ketinggian: APP_CONFIG.fisika.slider.ketinggian.defaultVal,
      waktu: APP_CONFIG.fisika.slider.waktu.defaultVal,
      records: [],
      varBebas: '',
      varTerikat: '',
      varKontrol: '',
      catatanLab: '',
    },
    misi4: {
      cekHitungEm: '',
      cekHitungChecked: false,
      interpretasi: '',
    },
    misi5: {
      alatDipilih: 'bidang_miring',
      panjangPapan: 4.5,
      jumlahKatrol: 3,
      lenganKuasa: 3.0,
      energiTerbarukan: 'mikrohidro',
      alasanDesain: '',
      prediksiHasil: '',
    },
    misi6: {
      kesimpulanHipotesis: '',
      kaitanHarian: '',
      pemahamanDiri: 'paham',
      refleksi: '',
    },
    misi7: {
      answers: {},
      hintsUsed: {},
      submitted: false,
      score: 0,
    },
  };
}

function loadSavedState(): AppState {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKey);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      identitas: { ...base.identitas, ...(parsed.identitas || {}) },
      misi1: { ...base.misi1, ...(parsed.misi1 || {}) },
      misi2: { ...base.misi2, ...(parsed.misi2 || {}) },
      misi3: { ...base.misi3, ...(parsed.misi3 || {}) },
      misi4: { ...base.misi4, ...(parsed.misi4 || {}) },
      misi5: { ...base.misi5, ...(parsed.misi5 || {}) },
      misi6: { ...base.misi6, ...(parsed.misi6 || {}) },
      misi7: { ...base.misi7, ...(parsed.misi7 || {}) },
    };
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadSavedState());
  const [validationError, setValidationError] = useState<string>('');
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [mascotImgFailed, setMascotImgFailed] = useState<boolean>(false);

  // Lab Maya animation state
  const [labPlaying, setLabPlaying] = useState<boolean>(true);
  const [slideMode, setSlideMode] = useState<boolean>(false);
  const slideProgressRef = useRef<number>(0);
  const wheelAngleRef = useRef<number>(0);
  const cartPhaseXRef = useRef<number>(0);

  const labCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Persist to localStorage + sync CSS font scale
  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(state.fontScale));
    try {
      localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Background Music controller: plays cheerfully in a loop from Misi 1 through final stage
  useEffect(() => {
    const bgm = bgmRef.current;
    if (!bgm) return;
    bgm.loop = true;
    bgm.volume = 0.28;

    const shouldPlay = state.currentStage >= 1 && state.audioEnabled;

    const tryPlay = () => {
      if (!bgm.paused) return;
      const p = bgm.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          const resumeOnGesture = () => {
            document.removeEventListener('pointerdown', resumeOnGesture);
            document.removeEventListener('keydown', resumeOnGesture);
            if (state.currentStage >= 1 && state.audioEnabled) {
              bgm.play().catch(() => {});
            }
          };
          document.addEventListener('pointerdown', resumeOnGesture, { once: true });
          document.addEventListener('keydown', resumeOnGesture, { once: true });
        });
      }
    };

    if (shouldPlay) {
      tryPlay();
    } else {
      if (!bgm.paused) bgm.pause();
      if (state.currentStage === 0) {
        try {
          bgm.currentTime = 0;
        } catch {
          // Ignore seek errors
        }
      }
    }
  }, [state.currentStage, state.audioEnabled]);

  // WebAudio Sound Effects
  const playTone = (freq: number, duration = 0.1, type: OscillatorType = 'sine', vol = 0.08) => {
    if (!state.audioEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore WebAudio error
    }
  };

  const playSuccessChime = () => {
    playTone(523.25, 0.11, 'triangle', 0.09);
    setTimeout(() => playTone(659.25, 0.12, 'triangle', 0.09), 90);
    setTimeout(() => playTone(783.99, 0.18, 'triangle', 0.09), 180);
  };

  const playRecordBeep = () => {
    playTone(660, 0.08, 'sine', 0.07);
    setTimeout(() => playTone(880, 0.12, 'sine', 0.07), 70);
  };

  const playErrorBeep = () => {
    playTone(260, 0.14, 'sawtooth', 0.05);
  };

  const launchConfetti = () => {
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#0284C7', '#059669', '#EA580C', '#F59E0B', '#38BDF8'];
    const particles = Array.from({ length: 48 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 80,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
    }));
    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.08;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });
      frame++;
      if (frame < 75) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    requestAnimationFrame(tick);
  };

  // Misi 3 Lab Maya Canvas Loop
  useEffect(() => {
    if (state.currentStage !== 3) return;
    let frameId = 0;
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const loop = () => {
      if (labPlaying && !reduced) {
        if (slideMode) {
          slideProgressRef.current += 0.012;
          wheelAngleRef.current += 0.24;
          if (slideProgressRef.current >= 1) {
            slideProgressRef.current = 1;
            setLabPlaying(false);
          }
        } else {
          wheelAngleRef.current += state.misi3.aktivitas * 0.04;
          cartPhaseXRef.current += state.misi3.aktivitas * 0.25;
        }
      }
      if (labCanvasRef.current) {
        drawLabScene(labCanvasRef.current, {
          aktivitas: state.misi3.aktivitas,
          massa: state.misi3.massa,
          ketinggian: state.misi3.ketinggian,
          waktu: state.misi3.waktu,
          slideMode,
          slideProgress: slideProgressRef.current,
          wheelAngle: wheelAngleRef.current,
          cartPhaseX: cartPhaseXRef.current,
        });
      }
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [
    state.currentStage,
    state.misi3.aktivitas,
    state.misi3.massa,
    state.misi3.ketinggian,
    state.misi3.waktu,
    labPlaying,
    slideMode,
  ]);

  // Misi 4 & 8 Data Chart Canvas
  useEffect(() => {
    if (state.currentStage === 4 || state.currentStage === 8) {
      drawDataChartCanvas(chartCanvasRef.current, state.misi3.records);
    }
  }, [state.currentStage, state.misi3.records]);

  const showValidation = (msg: string) => {
    playErrorBeep();
    setValidationError(msg);
  };

  const goToStage = (targetId: number) => {
    setValidationError('');
    setSlideMode(false);
    slideProgressRef.current = 0;
    setState((prev) => ({ ...prev, currentStage: targetId }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const completeAndAdvance = (stageId: number, nextId: number, bonusPoints = 20) => {
    setValidationError('');
    setSlideMode(false);
    slideProgressRef.current = 0;
    setState((prev) => {
      const alreadyDone = prev.completedStages.includes(stageId);
      const completedStages = alreadyDone
        ? prev.completedStages
        : [...prev.completedStages, stageId];
      if (!alreadyDone) {
        playSuccessChime();
        launchConfetti();
      }
      return {
        ...prev,
        completedStages,
        points: alreadyDone ? prev.points : prev.points + bonusPoints,
        stars: alreadyDone ? prev.stars : prev.stars + 1,
        unlockedStage: Math.max(prev.unlockedStage, Math.min(8, nextId)),
        currentStage: nextId,
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const doneCount = state.completedStages.filter((id) => id < 8).length;
  const pct = Math.round((doneCount / 8) * 100);
  const currentStageMeta = APP_CONFIG.stages[state.currentStage];

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#0F172A]">
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 pointer-events-none z-50"
        aria-hidden="true"
      />

      <audio ref={bgmRef} src={BGM_AUDIO_SRC} loop preload="auto" />

      {/* TOP BAR (3 ZONES: Brand | Progress | Accessibility & Reset) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#D8E1EE]">
        <div className="max-w-[1200px] mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="font-extrabold text-base tracking-tight whitespace-nowrap shrink-0 text-[#0F172A]">
            Bengkel IPA · SMPN 10 Jember
          </div>

          <div
            className="hidden md:flex items-center gap-3 flex-1 max-w-[400px]"
            aria-label="Progres misi belajar"
          >
            <div className="flex-1 h-2.5 bg-[#EDF2F8] rounded-full overflow-hidden border border-[#D8E1EE]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  background: 'linear-gradient(90deg, #0284C7, #059669)',
                }}
              />
            </div>
            <span className="tabular-nums text-xs font-extrabold text-[#475569] whitespace-nowrap">
              {doneCount}/8 Misi
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setState((p) => ({
                  ...p,
                  fontScale: Math.max(0.88, Number((p.fontScale - 0.08).toFixed(2))),
                }))
              }
              className="min-h-[38px] px-2.5 rounded-lg border border-[#D8E1EE] bg-white text-xs font-bold shadow-[0_2px_0_#C5D2E3] hover:bg-[#EDF2F8] cursor-pointer"
              aria-label="Perkecil ukuran huruf"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() =>
                setState((p) => ({
                  ...p,
                  fontScale: Math.min(1.25, Number((p.fontScale + 0.08).toFixed(2))),
                }))
              }
              className="min-h-[38px] px-2.5 rounded-lg border border-[#D8E1EE] bg-white text-xs font-bold shadow-[0_2px_0_#C5D2E3] hover:bg-[#EDF2F8] cursor-pointer"
              aria-label="Perbesar ukuran huruf"
            >
              A+
            </button>
            <button
              type="button"
              onClick={() => {
                const nextAudio = !state.audioEnabled;
                setState((p) => ({ ...p, audioEnabled: nextAudio }));
                if (nextAudio) playTone(520, 0.08);
              }}
              aria-pressed={!state.audioEnabled}
              className="min-h-[38px] px-3 rounded-lg border border-[#D8E1EE] bg-white text-xs font-bold shadow-[0_2px_0_#C5D2E3] hover:bg-[#EDF2F8] whitespace-nowrap cursor-pointer"
            >
              {state.audioEnabled ? 'Suara: Aktif' : 'Suara: Bisu'}
            </button>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="min-h-[38px] px-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] text-xs font-bold shadow-[0_2px_0_#FCA5A5] hover:bg-[#FEE2E2] whitespace-nowrap cursor-pointer"
            >
              Mulai Ulang
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1180px] mx-auto px-4 pt-5 pb-12">
        {/* Clean Unboxed Status Line */}
        <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
          <span>Kelas 8 · Fase D Kurikulum Merdeka</span>
          <span aria-hidden="true">·</span>
          <span>
            {state.identitas.nama.trim()
              ? `${state.identitas.nama.trim()} (${state.identitas.kelas})`
              : 'Siswa: Belum diisi'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Poin: {state.points}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Bintang: {state.stars}</span>
        </div>

        {/* Stepper / Peta Misi */}
        <nav className="overflow-x-auto pb-2 mb-4" aria-label="Peta Tahapan Misi">
          <div className="flex items-center gap-1.5 min-w-max">
            {APP_CONFIG.stages.map((st) => {
              const isActive = st.id === state.currentStage;
              const isDone = state.completedStages.includes(st.id);
              const isLocked = st.id > state.unlockedStage;
              return (
                <button
                  key={st.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => !isLocked && goToStage(st.id)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#0284C7] text-white border-[#0369A1] shadow-[0_3px_0_#0369A1]'
                      : isDone
                        ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] cursor-pointer'
                        : 'bg-white text-[#475569] border-[#D8E1EE] cursor-pointer'
                  } ${isLocked ? 'opacity-50 !cursor-not-allowed' : ''}`}
                >
                  <span
                    className={`w-5 h-5 rounded-md inline-flex items-center justify-center text-[11px] font-extrabold ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : isDone
                          ? 'bg-[#059669] text-white'
                          : 'bg-slate-900/10 text-[#0F172A]'
                    }`}
                  >
                    {isDone && !isActive ? '✓' : st.id}
                  </span>
                  <span>{st.short}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* MASCOT GUIDE: UMOY SOESY */}
        <section
          className="flex flex-col sm:flex-row items-start gap-4 rounded-2xl border border-[#BFDBFE] p-4 sm:p-5 mb-5 shadow-[0_4px_0_#BFDBFE]"
          style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)' }}
          aria-live="polite"
        >
          <div className="w-[72px] h-[72px] rounded-full overflow-hidden border-[2.5px] border-[#0284C7] shadow-[0_3px_0_#93C5FD] bg-[#DBEAFE] shrink-0 flex items-center justify-center">
            {!mascotImgFailed ? (
              <img
                src={MASCOT_PHOTO_SRC}
                alt="Umoy Soesy, Ahli Mekanik SMP Negeri 10 Jember"
                referrerPolicy="no-referrer"
                onError={() => setMascotImgFailed(true)}
                className="w-full h-full object-cover object-[center_15%] block"
              />
            ) : (
              <span className="font-extrabold text-lg text-[#0369A1]">US</span>
            )}
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#0369A1] m-0 mb-0.5">
              Umoy Soesy · Ahli Mekanik Bengkel Karya Jember
            </p>
            <p className="text-[15px] text-[#0F172A] m-0">{currentStageMeta.hint}</p>
          </div>
        </section>

        {/* STAGE CONTAINER */}
        <section className="card-3d p-5 sm:p-6" aria-live="polite">
          {state.currentStage === 0 && (
            <Stage0
              state={state}
              setState={setState}
              validationError={validationError}
              onNext={() => {
                if (state.identitas.nama.trim().length < 2) {
                  return showValidation('Isi Nama Lengkap Siswa minimal 2 huruf sebelum melanjutkan.');
                }
                if (!String(state.identitas.absen).trim() || Number(state.identitas.absen) < 1) {
                  return showValidation('Isi Nomor Absen dengan benar (angka 1 atau lebih).');
                }
                completeAndAdvance(0, 1, 15);
              }}
            />
          )}

          {state.currentStage === 1 && (
            <Stage1
              state={state}
              setState={setState}
              playTone={playTone}
              validationError={validationError}
              onPrev={() => goToStage(0)}
              onNext={() => {
                if (state.misi1.pertanyaanSiswa.trim().length < 10) {
                  return showValidation('Tuliskan pertanyaan penyelidikanmu minimal 10 karakter.');
                }
                if (!state.misi1.prediksiArah) {
                  return showValidation('Pilih salah satu prediksi awal perubahan energi.');
                }
                if (state.misi1.hipotesis.trim().length < 10) {
                  return showValidation('Tuliskan alasan dugaan awal (hipotesis) minimal 10 karakter.');
                }
                completeAndAdvance(1, 2, 20);
              }}
            />
          )}

          {state.currentStage === 2 && (
            <Stage2
              state={state}
              setState={setState}
              playTone={playTone}
              playSuccessChime={playSuccessChime}
              playErrorBeep={playErrorBeep}
              validationError={validationError}
              onPrev={() => goToStage(1)}
              onNext={() => {
                const matchDone = APP_CONFIG.misi2Matching.every((m) =>
                  Boolean(state.misi2.matching[m.id]),
                );
                const quizDone = APP_CONFIG.misi2Quiz.every(
                  (q) => state.misi2.quizAnswers[q.id] !== undefined,
                );
                if (!matchDone) {
                  return showValidation(
                    'Lengkapi semua 5 pasangan konsep pada Aktivitas A terlebih dahulu.',
                  );
                }
                if (!quizDone) {
                  return showValidation(
                    'Jawab semua pertanyaan pada Mini-Kuis Aktivitas B sebelum melanjutkan.',
                  );
                }
                completeAndAdvance(2, 3, 20);
              }}
            />
          )}

          {state.currentStage === 3 && (
            <Stage3
              state={state}
              setState={setState}
              labCanvasRef={labCanvasRef}
              labPlaying={labPlaying}
              setLabPlaying={setLabPlaying}
              slideMode={slideMode}
              onToggleSlideMode={() => {
                if (state.misi3.ketinggian <= 0 && !slideMode) {
                  return showValidation(
                    'Naikkan Ketinggian (h > 0 m) terlebih dahulu untuk menguji luncuran turun dari Ep ke Ek!',
                  );
                }
                setValidationError('');
                slideProgressRef.current = 0;
                setSlideMode((s) => !s);
                setLabPlaying(true);
                playTone(580, 0.08);
              }}
              onRecordData={() => {
                const { aktivitas, massa, ketinggian, waktu } = state.misi3;
                const phys = computePhysics(aktivitas, massa, ketinggian, waktu);
                playRecordBeep();
                setValidationError('');
                setState((prev) => ({
                  ...prev,
                  misi3: {
                    ...prev.misi3,
                    records: [
                      ...prev.misi3.records,
                      {
                        aktivitas,
                        label: getActivityLabel(aktivitas),
                        massa,
                        ketinggian,
                        waktu,
                        ep: phys.ep,
                        ek: phys.ek,
                        em: phys.em,
                        daya: phys.daya,
                      },
                    ],
                  },
                }));
              }}
              validationError={validationError}
              onPrev={() => goToStage(2)}
              onNext={() => {
                if (state.misi3.records.length < 3) {
                  return showValidation(
                    `Kamu baru merekam ${state.misi3.records.length} percobaan. Rekam minimal 3 Data Simulasi dengan variasi slider!`,
                  );
                }
                if (
                  state.misi3.varBebas.trim().length < 3 ||
                  state.misi3.varTerikat.trim().length < 3 ||
                  state.misi3.varKontrol.trim().length < 3
                ) {
                  return showValidation(
                    'Lengkapi isian Variabel Bebas, Variabel Terikat, dan Variabel Kontrol.',
                  );
                }
                if (state.misi3.catatanLab.trim().length < 8) {
                  return showValidation('Tuliskan catatan pengamatan percobaanmu minimal 8 karakter.');
                }
                completeAndAdvance(3, 4, 25);
              }}
            />
          )}

          {state.currentStage === 4 && (
            <Stage4
              state={state}
              setState={setState}
              chartCanvasRef={chartCanvasRef}
              playSuccessChime={playSuccessChime}
              playErrorBeep={playErrorBeep}
              validationError={validationError}
              onPrev={() => goToStage(3)}
              onNext={() => {
                if (state.misi4.interpretasi.trim().length < 15) {
                  return showValidation(
                    'Tuliskan interpretasi pola data berdasarkan grafik minimal 15 karakter.',
                  );
                }
                completeAndAdvance(4, 5, 20);
              }}
            />
          )}

          {state.currentStage === 5 && (
            <Stage5
              state={state}
              setState={setState}
              playTone={playTone}
              validationError={validationError}
              showValidation={showValidation}
              onPrev={() => goToStage(4)}
              onNext={() => completeAndAdvance(5, 6, 25)}
            />
          )}

          {state.currentStage === 6 && (
            <Stage6
              state={state}
              setState={setState}
              validationError={validationError}
              onPrev={() => goToStage(5)}
              onNext={() => {
                if (state.misi6.kesimpulanHipotesis.trim().length < 15) {
                  return showValidation('Tuliskan kesimpulan terhadap hipotesis minimal 15 karakter.');
                }
                if (state.misi6.kaitanHarian.trim().length < 10) {
                  return showValidation(
                    'Tuliskan contoh penerapan di kehidupan sehari-hari minimal 10 karakter.',
                  );
                }
                if (state.misi6.refleksi.trim().length < 10) {
                  return showValidation('Tuliskan refleksi belajarmu minimal 10 karakter.');
                }
                completeAndAdvance(6, 7, 20);
              }}
            />
          )}

          {state.currentStage === 7 && (
            <Stage7
              state={state}
              setState={setState}
              playTone={playTone}
              playSuccessChime={playSuccessChime}
              launchConfetti={launchConfetti}
              validationError={validationError}
              showValidation={showValidation}
              onPrev={() => goToStage(6)}
              onNext={() => {
                if (!state.misi7.submitted) return;
                completeAndAdvance(7, 8, 30);
              }}
            />
          )}

          {state.currentStage === 8 && (
            <Stage8
              state={state}
              chartCanvasRef={chartCanvasRef}
              onPrev={() => goToStage(7)}
              onDownloadPdf={async () => {
                drawDataChartCanvas(chartCanvasRef.current, state.misi3.records);
                const { exportLkpdPdf } = await import('./pdfExport');
                exportLkpdPdf(state, chartCanvasRef.current);
                playSuccessChime();
              }}
            />
          )}
        </section>
      </main>

      {/* MODAL KONFIRMASI MULAI ULANG */}
      {showResetModal && (
        <div
          className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resetModalTitle"
        >
          <div className="card-3d max-w-[460px] w-full p-6">
            <h2 id="resetModalTitle" className="text-xl font-extrabold mb-2">
              Mulai Ulang LKPD?
            </h2>
            <p className="text-[#475569] mt-0 mb-5 text-sm">
              Semua jawaban, data percobaan Lab Maya, poin, dan lencana yang tersimpan di perangkat
              ini akan dihapus. Apakah kamu yakin?
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(APP_CONFIG.storageKey);
                  } catch {
                    // Ignore
                  }
                  setShowResetModal(false);
                  setValidationError('');
                  setSlideMode(false);
                  slideProgressRef.current = 0;
                  setState(createInitialState());
                }}
                className="btn-3d bg-[#FEF2F2] text-[#DC2626] border-[#FECACA] shadow-[0_3px_0_#FCA5A5]"
              >
                Ya, Hapus &amp; Mulai Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   SUB-KOMPONEN TAHAP 0 s.d. TAHAP 8
   ============================================================================ */
interface StageBaseProps {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  validationError: string;
}

function ValidationBanner({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <div
      className="mt-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] font-bold text-sm"
      role="alert"
    >
      {msg}
    </div>
  );
}

function Stage0({
  state,
  setState,
  validationError,
  onNext,
}: StageBaseProps & { onNext: () => void }) {
  const kelasOptions = [
    'VIII-A',
    'VIII-B',
    'VIII-C',
    'VIII-D',
    'VIII-E',
    'VIII-F',
    'VIII-G',
    'VIII-H',
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#0F172A] mb-1">{APP_CONFIG.topik}</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>{APP_CONFIG.sekolah}</span>
        <span aria-hidden="true">·</span>
        <span>{APP_CONFIG.jenjang}</span>
        <span aria-hidden="true">·</span>
        <span>{APP_CONFIG.mapel}</span>
        <span aria-hidden="true">·</span>
        <span>Alokasi {APP_CONFIG.durasi}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#D8E1EE] bg-[#F8FAFC] p-4">
          <h2 className="text-base font-extrabold mb-2">Misi Besar di Bengkel Karya Jember</h2>
          <p className="text-sm text-[#0F172A] mb-3">
            Gudang hasil bumi di sekitar <strong>{APP_CONFIG.sekolah}</strong> sedang memanen karung
            biji kopi kering. Kamu ditugaskan bersama <strong>Umoy Soesy (Ahli Mekanik)</strong>{' '}
            untuk menyelidiki bagaimana aktivitas mendorong gerobak mengubah energi, menghitung usaha
            dan daya, serta memilih pesawat sederhana yang paling hemat tenaga!
          </p>
          <h3 className="text-sm font-extrabold mb-1.5">Tujuan Pembelajaran</h3>
          <ul className="m-0 pl-5 text-sm text-[#475569] space-y-1">
            {APP_CONFIG.tujuanPembelajaran.map((tp) => (
              <li key={tp}>{tp}</li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-extrabold mb-3">Kartu Identitas Siswa</h2>
          <div className="mb-3.5">
            <label className="block text-sm font-bold mb-1" htmlFor="inpNama">
              Nama Lengkap Siswa *
            </label>
            <input
              id="inpNama"
              type="text"
              placeholder="Contoh: Siti Rahmawati"
              value={state.identitas.nama}
              onChange={(e) =>
                setState((p) => ({ ...p, identitas: { ...p.identitas, nama: e.target.value } }))
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3.5">
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="inpKelas">
                Kelas *
              </label>
              <select
                id="inpKelas"
                value={state.identitas.kelas}
                onChange={(e) =>
                  setState((p) => ({ ...p, identitas: { ...p.identitas, kelas: e.target.value } }))
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
              >
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="inpAbsen">
                Nomor Absen *
              </label>
              <input
                id="inpAbsen"
                type="number"
                min={1}
                max={45}
                placeholder="1 - 40"
                value={state.identitas.absen}
                onChange={(e) =>
                  setState((p) => ({ ...p, identitas: { ...p.identitas, absen: e.target.value } }))
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="inpTanggal">
              Tanggal Pengerjaan
            </label>
            <input
              id="inpTanggal"
              type="text"
              readOnly
              value={state.identitas.tanggal}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] text-sm"
            />
          </div>
        </div>
      </div>

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <span className="text-sm text-[#475569]">Progres tersimpan otomatis di perangkat ini.</span>
        <button
          type="button"
          onClick={onNext}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1] hover:bg-[#0376B3]"
        >
          Mulai Misi 1 →
        </button>
      </div>
    </div>
  );
}

function Stage1({
  state,
  setState,
  playTone,
  validationError,
  onPrev,
  onNext,
}: StageBaseProps & {
  playTone: (f: number, d?: number) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const prediksiOpts = [
    'Semakin cepat aktivitas/dorongan, Energi Kinetik makin besar; semakin tinggi posisi, Energi Potensial makin besar',
    'Kecepatan aktivitas hanya memengaruhi Energi Potensial, tidak memengaruhi Energi Kinetik',
    'Ketinggian dan kecepatan tidak memengaruhi jumlah Usaha dan Energi benda',
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Misi 1 · Temukan Masalah</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>Fenomena Kontekstual Jember</span>
        <span aria-hidden="true">·</span>
        <span>Merumuskan Pertanyaan &amp; Dugaan Awal</span>
      </div>

      <div className="rounded-xl border border-[#D8E1EE] bg-[#F8FAFC] p-4 mb-4">
        <h2 className="text-base font-extrabold mb-2">Kasus di Gudang Kopi Lereng Argopuro</h2>
        <p className="text-sm mb-2">Pagi itu, dua pekerja di Jember menghadapi dua kejadian berbeda:</p>
        <ol className="m-0 pl-5 text-sm space-y-1.5">
          <li>
            <strong>Kejadian A:</strong> Pak Dimas mendorong peti kopi yang roda gerobaknya
            tersangkut batu selama 3 menit sampai berkeringat, tetapi peti{' '}
            <em>tidak bergeser sedikit pun</em>.
          </li>
          <li>
            <strong>Kejadian B:</strong> Bu Sari mendorong gerobak kopi di jalan menanjak dengan
            kecepatan berbeda-beda (jalan santai lalu berlari kecil) menuju gudang atas setinggi 4
            meter.
          </li>
        </ol>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-bold mb-1" htmlFor="inpPertanyaan1">
          1. Pertanyaan Penyelidikan Siswa *
        </label>
        <span className="block text-xs text-[#475569] mb-1.5">
          Tuliskan 1 pertanyaan ilmiahmu terkait kejadian di atas (misalnya: mengapa mendorong benda
          diam tidak menghasilkan usaha, atau bagaimana kecepatan/tinggi mengubah energi).
        </span>
        <textarea
          id="inpPertanyaan1"
          rows={3}
          placeholder="Tuliskan pertanyaan penyelidikanmu di sini..."
          value={state.misi1.pertanyaanSiswa}
          onChange={(e) =>
            setState((p) => ({
              ...p,
              misi1: { ...p.misi1, pertanyaanSiswa: e.target.value },
            }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <div className="mb-4">
        <span className="block text-sm font-bold mb-1">2. Prediksi Awal Perubahan Energi *</span>
        <span className="block text-xs text-[#475569] mb-2">
          Pilih pernyataan dugaan awal yang menurutmu paling tepat sebelum melakukan percobaan di
          Lab Maya:
        </span>
        <div className="flex flex-col gap-2.5">
          {prediksiOpts.map((opt, idx) => {
            const selected = state.misi1.prediksiArah === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  playTone(540, 0.06);
                  setState((p) => ({ ...p, misi1: { ...p.misi1, prediksiArah: opt } }));
                }}
                className={`flex items-start gap-3 w-full p-3 rounded-xl border text-left text-sm cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[#EFF6FF] border-[#0284C7] shadow-[0_2px_0_#0284C7] font-bold'
                    : 'bg-white border-[#D8E1EE] shadow-[0_2px_0_#C5D2E3] hover:bg-[#F8FAFC]'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-md inline-flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    selected ? 'bg-[#0284C7] text-white' : 'bg-[#EDF2F8] text-[#0F172A]'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-2">
        <label className="block text-sm font-bold mb-1" htmlFor="inpHipotesis1">
          3. Alasan &amp; Dugaan Awal (Hipotesis) *
        </label>
        <span className="block text-xs text-[#475569] mb-1.5">
          Jelaskan singkat alasan dugaanmu terhadap kasus Pak Dimas (peti tidak bergeser) dan
          kasus Bu Sari!
        </span>
        <textarea
          id="inpHipotesis1"
          rows={3}
          placeholder="Menurut dugaan awal saya..."
          value={state.misi1.hipotesis}
          onChange={(e) =>
            setState((p) => ({ ...p, misi1: { ...p.misi1, hipotesis: e.target.value } }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1]"
        >
          Simpan &amp; Lanjut ke Misi 2 →
        </button>
      </div>
    </div>
  );
}

function Stage2({
  state,
  setState,
  playTone,
  playSuccessChime,
  playErrorBeep,
  validationError,
  onPrev,
  onNext,
}: StageBaseProps & {
  playTone: (f: number, d?: number) => void;
  playSuccessChime: () => void;
  playErrorBeep: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const m2 = state.misi2;
  const answerOptions = [
    'Usaha (W = F x s)',
    'Energi Kinetik (Ek)',
    'Energi Potensial (Ep)',
    'Pesawat Sederhana (Bidang Miring)',
    'Energi Terbarukan (Mikrohidro)',
  ];

  const tabTitles = [
    '1. Usaha & Daya',
    '2. Energi Kinetik & Potensial',
    '3. Energi Terbarukan',
    '4. Pesawat Sederhana',
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Misi 2 · Pelajari Konsep</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>Materi Interaktif</span>
        <span aria-hidden="true">·</span>
        <span>Kegiatan Pasangkan Konsep &amp; Mini-Kuis</span>
      </div>

      <div className="flex flex-wrap gap-2 bg-[#EDF2F8] p-1.5 rounded-xl border border-[#D8E1EE] mb-4" role="tablist">
        {tabTitles.map((t, idx) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={m2.activeTab === idx}
            onClick={() => {
              playTone(480, 0.05);
              setState((p) => ({ ...p, misi2: { ...p.misi2, activeTab: idx } }));
            }}
            className={`flex-1 min-w-[140px] min-h-[42px] px-3 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
              m2.activeTab === idx
                ? 'bg-white text-[#0369A1] shadow-[0_2px_0_#C5D2E3]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[#D8E1EE] bg-white p-4 mb-5 text-sm">
        {m2.activeTab === 0 && (
          <div>
            <h3 className="text-base font-extrabold mb-2">Usaha (W) dan Daya (P)</h3>
            <p className="mb-2">
              Dalam IPA, <strong>Usaha (W)</strong> terjadi jika gaya (F) menyebabkan benda berpindah
              sejauh (s):
            </p>
            <div className="rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] p-3 mb-2 font-extrabold tabular-nums">
              W = F × s &nbsp;&nbsp;(satuan: Joule, J)
            </div>
            <p className="mb-2">
              Sedangkan <strong>Daya (P)</strong> adalah laju melakukan usaha tiap satuan waktu (t):
            </p>
            <div className="rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] p-3 mb-3 font-extrabold tabular-nums">
              P = W / t &nbsp;&nbsp;(satuan: Watt, W)
            </div>
            <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] text-[#78350F] p-3">
              <strong>Waspadai Miskonsepsi!</strong> Merasa lelah mendorong tembok atau peti macet
              belum tentu melakukan usaha fisika. Jika perpindahan s = 0 m, maka Usaha W = 0 J.
            </div>
          </div>
        )}
        {m2.activeTab === 1 && (
          <div>
            <h3 className="text-base font-extrabold mb-2">
              Energi Kinetik, Potensial &amp; Mekanik
            </h3>
            <p className="mb-2">
              <strong>Energi Kinetik (Ek)</strong> dimiliki benda karena kecepatannya (v), sedangkan{' '}
              <strong>Energi Potensial Gravitasi (Ep)</strong> dimiliki benda karena ketinggiannya
              (h):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3 tabular-nums">
              <div className="rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] p-3">
                <strong>Energi Kinetik</strong>
                <br />
                Ek = ½ × m × v² (J)
              </div>
              <div className="rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] p-3">
                <strong>Energi Potensial</strong>
                <br />
                Ep = m × g × h (J)
              </div>
            </div>
            <p className="m-0">
              <strong>Energi Mekanik (Em)</strong> = Ep + Ek. Pada sistem tanpa gesekan, energi hanya
              berubah bentuk (misal Ep berubah menjadi Ek saat benda turun), bukan hilang! Perubahan
              energi mekanik sama dengan Usaha total (W = ΔEm).
            </p>
          </div>
        )}
        {m2.activeTab === 2 && (
          <div>
            <h3 className="text-base font-extrabold mb-2">
              Sumber Energi Terbarukan di Sekitar Kita
            </h3>
            <p className="mb-2">
              Energi terbarukan berasal dari sumber daya alam yang dapat pulih secara berkelanjutan
              dan ramah lingkungan:
            </p>
            <ul className="m-0 pl-5 space-y-1">
              <li>
                <strong>Energi Air (PLTA / Mikrohidro):</strong> Memanfaatkan aliran sungai deras di
                lereng pegunungan seperti Argopuro Jember untuk memutar turbin.
              </li>
              <li>
                <strong>Energi Surya (PLTS):</strong> Panel surya mengubah energi cahaya matahari
                menjadi listrik untuk penerangan atau pengering hasil bumi.
              </li>
              <li>
                <strong>Biomassa:</strong> Pemanfaatan limbah organik (seperti kulit kopi atau sekam)
                menjadi bahan bakar terbarukan.
              </li>
              <li>
                <strong>Energi Angin (PLTB):</strong> Energi kinetik angin memutar kincir penghasil
                listrik.
              </li>
            </ul>
          </div>
        )}
        {m2.activeTab === 3 && (
          <div>
            <h3 className="text-base font-extrabold mb-2">
              Pesawat Sederhana &amp; Keuntungan Mekanis (KM)
            </h3>
            <p className="mb-2">
              Pesawat sederhana membantu pekerjaan manusia dengan memperbesar gaya atau mengubah arah
              gaya:
            </p>
            <ul className="m-0 pl-5 space-y-1 mb-3">
              <li>
                <strong>Bidang Miring:</strong> Papan miring untuk menaikkan beban; KM = panjang
                lintasan (s) / tinggi (h).
              </li>
              <li>
                <strong>Pengungkit (Tuas):</strong> KM = Lengan Kuasa (lk) / Lengan Beban (lb).
              </li>
              <li>
                <strong>Katrol:</strong> Katrol tetap (KM = 1), Katrol bebas (KM = 2), Katrol majemuk
                (KM = jumlah tali penahan beban).
              </li>
              <li>
                <strong>Roda Berporos:</strong> Memperkecil gesekan dan mempermudah gerak gerobak.
              </li>
            </ul>
            <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] text-[#78350F] p-3">
              <strong>Fakta Penting:</strong> Pesawat sederhana memperkecil gaya dorong/tarik,
              tetapi <strong>TIDAK mengurangi jumlah Usaha (W)</strong> yang dibutuhkan!
            </div>
          </div>
        )}
      </div>

      <hr className="border-t border-[#D8E1EE] my-5" />

      <h2 className="text-lg font-extrabold mb-1">
        Aktivitas A · Pasangkan Fenomena dengan Konsep IPA *
      </h2>
      <p className="text-sm text-[#475569] mb-3">
        Pilih konsep yang tepat untuk setiap situasi di bawah ini:
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        {APP_CONFIG.misi2Matching.map((item, idx) => {
          const val = m2.matching[item.id] || '';
          const isCorrect = val === item.answer;
          return (
            <div
              key={item.id}
              className={`p-3.5 rounded-xl border flex flex-col gap-2 ${
                m2.matchingChecked
                  ? isCorrect
                    ? 'border-[#059669] bg-[#ECFDF5]'
                    : 'border-[#DC2626] bg-[#FEF2F2]'
                  : 'border-[#D8E1EE] bg-white'
              }`}
            >
              <label htmlFor={`match_${item.id}`} className="font-bold text-sm">
                {idx + 1}. {item.prompt}
              </label>
              <select
                id={`match_${item.id}`}
                value={val}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    misi2: {
                      ...p.misi2,
                      matchingChecked: false,
                      matching: { ...p.misi2.matching, [item.id]: e.target.value },
                    },
                  }))
                }
                className="w-full min-h-[42px] px-3 py-1.5 rounded-lg border border-[#D8E1EE] bg-white text-sm"
              >
                <option value="">-- Pilih Konsep IPA --</option>
                {answerOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {m2.matchingChecked && (
                <span
                  className={`text-xs font-bold ${
                    isCorrect ? 'text-[#047857]' : 'text-[#DC2626]'
                  }`}
                >
                  {isCorrect
                    ? '✓ Tepat sekali!'
                    : '✕ Belum tepat, periksa lagi kartu konsep di atas.'}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          const allRight = APP_CONFIG.misi2Matching.every((m) => m2.matching[m.id] === m.answer);
          if (allRight) playSuccessChime();
          else playErrorBeep();
          setState((p) => ({ ...p, misi2: { ...p.misi2, matchingChecked: true } }));
        }}
        className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
      >
        Periksa Pasangan Konsep
      </button>

      <hr className="border-t border-[#D8E1EE] my-5" />

      <h2 className="text-lg font-extrabold mb-3">Aktivitas B · Mini-Kuis Pemahaman Konsep *</h2>
      <div className="space-y-4">
        {APP_CONFIG.misi2Quiz.map((q, qIdx) => {
          const chosen = m2.quizAnswers[q.id];
          const hintLvl = m2.quizHintsUsed[q.id] || 0;
          const showResult = m2.quizChecked && chosen !== undefined;
          const isOk = chosen === q.correctIndex;
          return (
            <div key={q.id} className="rounded-xl border border-[#D8E1EE] bg-white p-4">
              <p className="font-bold text-sm mt-0 mb-3">
                {qIdx + 1}. {q.question}
              </p>
              <div className="flex flex-col gap-2">
                {q.options.map((opt, oIdx) => {
                  const isSel = chosen === oIdx;
                  let styleCls =
                    'bg-white border-[#D8E1EE] shadow-[0_2px_0_#C5D2E3] hover:bg-[#F8FAFC]';
                  if (showResult) {
                    if (oIdx === q.correctIndex)
                      styleCls = 'bg-[#ECFDF5] border-[#059669] text-[#065F46] font-bold';
                    else if (isSel)
                      styleCls = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                  } else if (isSel) {
                    styleCls = 'bg-[#EFF6FF] border-[#0284C7] shadow-[0_2px_0_#0284C7] font-bold';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        playTone(520, 0.05);
                        setState((p) => ({
                          ...p,
                          misi2: {
                            ...p.misi2,
                            quizChecked: false,
                            quizAnswers: { ...p.misi2.quizAnswers, [q.id]: oIdx },
                          },
                        }));
                      }}
                      className={`flex items-start gap-3 w-full p-3 rounded-xl border text-left text-sm cursor-pointer ${styleCls}`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md inline-flex items-center justify-center text-xs font-extrabold shrink-0 ${
                          isSel ? 'bg-[#0284C7] text-white' : 'bg-[#EDF2F8] text-[#0F172A]'
                        }`}
                      >
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => {
                    if (hintLvl < 2) {
                      playTone(600, 0.07);
                      setState((p) => ({
                        ...p,
                        misi2: {
                          ...p.misi2,
                          quizHintsUsed: { ...p.misi2.quizHintsUsed, [q.id]: hintLvl + 1 },
                        },
                      }));
                    }
                  }}
                  className="min-h-[36px] px-3 rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] text-xs font-bold cursor-pointer"
                >
                  {hintLvl === 0
                    ? 'Minta Petunjuk 1'
                    : hintLvl === 1
                      ? 'Minta Petunjuk 2'
                      : 'Petunjuk Terbuka'}
                </button>
              </div>
              {hintLvl >= 1 && (
                <p className="mt-2 mb-0 text-xs text-[#0369A1]">
                  <strong>Petunjuk 1:</strong> {q.hint1}
                </p>
              )}
              {hintLvl >= 2 && (
                <p className="mt-1 mb-0 text-xs text-[#C2410C]">
                  <strong>Petunjuk 2:</strong> {q.hint2}
                </p>
              )}
              {showResult && (
                <div
                  className={`mt-3 p-3 rounded-lg border text-sm ${
                    isOk
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      : 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
                  }`}
                >
                  <strong>{isOk ? 'Benar!' : 'Mari pelajari:'}</strong> {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          const allOk = APP_CONFIG.misi2Quiz.every((q) => m2.quizAnswers[q.id] === q.correctIndex);
          if (allOk) playSuccessChime();
          else playErrorBeep();
          setState((p) => ({ ...p, misi2: { ...p.misi2, quizChecked: true } }));
        }}
        className="btn-3d mt-4 bg-[#059669] text-white border-[#047857] shadow-[0_4px_0_#047857]"
      >
        Periksa Mini-Kuis
      </button>

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1]"
        >
          Lanjut ke Lab Maya (Misi 3) →
        </button>
      </div>
    </div>
  );
}

function Stage3({
  state,
  setState,
  labCanvasRef,
  labPlaying,
  setLabPlaying,
  slideMode,
  onToggleSlideMode,
  onRecordData,
  validationError,
  onPrev,
  onNext,
}: StageBaseProps & {
  labCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  labPlaying: boolean;
  setLabPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  slideMode: boolean;
  onToggleSlideMode: () => void;
  onRecordData: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const m3 = state.misi3;
  const cfg = APP_CONFIG.fisika.slider;
  const phys = computePhysics(m3.aktivitas, m3.massa, m3.ketinggian, m3.waktu);

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">
        Misi 3 · Lab Maya: Simulasi Perubahan Energi
      </h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>Simulasi Slider Aktivitas &amp; Lintasan 3D</span>
        <span aria-hidden="true">·</span>
        <span>Rekam Minimal 3 Percobaan</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5">
        <div>
          <div className="rounded-xl border border-[#D8E1EE] bg-white overflow-hidden">
            <canvas
              ref={labCanvasRef}
              width={660}
              height={310}
              className="w-full h-auto block"
              aria-label="Simulasi Perubahan Energi Gerobak Kopi di Bengkel Jember"
            />
          </div>

          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              onClick={() => setLabPlaying((p) => !p)}
              className="min-h-[38px] px-3 rounded-lg border border-[#D8E1EE] bg-white text-xs font-bold shadow-[0_2px_0_#C5D2E3] cursor-pointer"
            >
              {labPlaying ? 'Jeda Animasi' : 'Putar Simulasi'}
            </button>
            <button
              type="button"
              onClick={onToggleSlideMode}
              className="min-h-[38px] px-3 rounded-lg border border-[#C2410C] bg-[#EA580C] text-white text-xs font-bold shadow-[0_2px_0_#C2410C] cursor-pointer"
            >
              {slideMode ? 'Kembali ke Mode Slider' : 'Uji Luncuran (Ep -> Ek)'}
            </button>
            <button
              type="button"
              onClick={onRecordData}
              className="btn-3d bg-[#059669] text-white border-[#047857] shadow-[0_4px_0_#047857] text-sm"
            >
              Rekam Data ke Tabel ({m3.records.length}/3 min)
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
            <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-2.5">
              <div className="text-xs font-bold text-[#475569]">Energi Potensial (Ep)</div>
              <div className="text-base font-extrabold tabular-nums text-[#0369A1]">
                {fmtNum(phys.ep, 0)} J
              </div>
            </div>
            <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-2.5">
              <div className="text-xs font-bold text-[#475569]">Energi Kinetik (Ek)</div>
              <div className="text-base font-extrabold tabular-nums text-[#C2410C]">
                {fmtNum(phys.ek, 0)} J
              </div>
            </div>
            <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-2.5">
              <div className="text-xs font-bold text-[#475569]">Energi Mekanik / W</div>
              <div className="text-base font-extrabold tabular-nums text-[#047857]">
                {fmtNum(phys.em, 0)} J
              </div>
            </div>
            <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-2.5">
              <div className="text-xs font-bold text-[#475569]">Daya Rata-rata (P)</div>
              <div className="text-base font-extrabold tabular-nums text-[#0F172A]">
                {fmtNum(phys.daya, 1)} W
              </div>
            </div>
          </div>
        </div>

        <div>
          {/* SLIDER 1: AKTIVITAS */}
          <div className="rounded-xl border border-[#D8E1EE] bg-[#EDF2F8] p-3 mb-3">
            <div className="flex justify-between items-baseline gap-2 mb-1">
              <label className="text-sm font-bold" htmlFor="sldAktivitas">
                Slider Aktivitas (Kecepatan v)
              </label>
              <span className="text-sm font-extrabold tabular-nums text-[#0369A1]">
                {fmtNum(m3.aktivitas, 1)} m/s · {getActivityLabel(m3.aktivitas)}
              </span>
            </div>
            <input
              id="sldAktivitas"
              type="range"
              min={cfg.aktivitas.min}
              max={cfg.aktivitas.max}
              step={cfg.aktivitas.step}
              value={m3.aktivitas}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  misi3: { ...p.misi3, aktivitas: Number(e.target.value) },
                }))
              }
              className="w-full h-7 accent-[#0284C7] cursor-pointer"
            />
            <div className="flex justify-between text-xs text-[#64748B]">
              <span>0 m/s (Diam)</span>
              <span>5 m/s</span>
              <span>10 m/s (Sprint)</span>
            </div>
          </div>

          {/* SLIDER 2: MASSA */}
          <div className="rounded-xl border border-[#D8E1EE] bg-[#EDF2F8] p-3 mb-3">
            <div className="flex justify-between items-baseline gap-2 mb-1">
              <label className="text-sm font-bold" htmlFor="sldMassa">
                Massa Beban Karung (m)
              </label>
              <span className="text-sm font-extrabold tabular-nums text-[#0369A1]">
                {m3.massa} kg
              </span>
            </div>
            <input
              id="sldMassa"
              type="range"
              min={cfg.massa.min}
              max={cfg.massa.max}
              step={cfg.massa.step}
              value={m3.massa}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  misi3: { ...p.misi3, massa: Number(e.target.value) },
                }))
              }
              className="w-full h-7 accent-[#0284C7] cursor-pointer"
            />
            <div className="flex justify-between text-xs text-[#64748B]">
              <span>10 kg</span>
              <span>45 kg</span>
              <span>80 kg</span>
            </div>
          </div>

          {/* SLIDER 3: KETINGGIAN */}
          <div className="rounded-xl border border-[#D8E1EE] bg-[#EDF2F8] p-3 mb-3">
            <div className="flex justify-between items-baseline gap-2 mb-1">
              <label className="text-sm font-bold" htmlFor="sldTinggi">
                Ketinggian Posisi (h)
              </label>
              <span className="text-sm font-extrabold tabular-nums text-[#0369A1]">
                {m3.ketinggian} m
              </span>
            </div>
            <input
              id="sldTinggi"
              type="range"
              min={cfg.ketinggian.min}
              max={cfg.ketinggian.max}
              step={cfg.ketinggian.step}
              value={m3.ketinggian}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  misi3: { ...p.misi3, ketinggian: Number(e.target.value) },
                }))
              }
              className="w-full h-7 accent-[#0284C7] cursor-pointer"
            />
            <div className="flex justify-between text-xs text-[#64748B]">
              <span>0 m (Dasar)</span>
              <span>6 m</span>
              <span>12 m</span>
            </div>
          </div>

          {/* SLIDER 4: WAKTU */}
          <div className="rounded-xl border border-[#D8E1EE] bg-[#EDF2F8] p-3 mb-3">
            <div className="flex justify-between items-baseline gap-2 mb-1">
              <label className="text-sm font-bold" htmlFor="sldWaktu">
                Waktu Aktivitas (t)
              </label>
              <span className="text-sm font-extrabold tabular-nums text-[#0369A1]">
                {m3.waktu} s
              </span>
            </div>
            <input
              id="sldWaktu"
              type="range"
              min={cfg.waktu.min}
              max={cfg.waktu.max}
              step={cfg.waktu.step}
              value={m3.waktu}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  misi3: { ...p.misi3, waktu: Number(e.target.value) },
                }))
              }
              className="w-full h-7 accent-[#0284C7] cursor-pointer"
            />
            <div className="flex justify-between text-xs text-[#64748B]">
              <span>2 s</span>
              <span>11 s</span>
              <span>20 s</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] text-[#78350F] p-3 text-xs">
            <strong>Asumsi &amp; Keterbatasan Simulasi:</strong>
            <ul className="m-0 mt-1 pl-4 space-y-0.5">
              {APP_CONFIG.fisika.asumsiSimulasi.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <hr className="border-t border-[#D8E1EE] my-5" />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <h2 className="text-lg font-extrabold">Tabel Hasil Percobaan (Data Simulasi)</h2>
        <span className="text-xs text-[#475569]">
          Catatan: Seluruh angka di bawah adalah <strong>data simulasi</strong> berdasarkan model
          fisika.
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D8E1EE] bg-white mb-5">
        <table className="w-full border-collapse text-sm min-w-[640px]">
          <thead>
            <tr className="bg-[#EDF2F8] text-left">
              <th className="p-2.5 font-extrabold">No</th>
              <th className="p-2.5 font-extrabold">Aktivitas (v)</th>
              <th className="p-2.5 font-extrabold">Massa</th>
              <th className="p-2.5 font-extrabold">Tinggi</th>
              <th className="p-2.5 font-extrabold">Waktu</th>
              <th className="p-2.5 font-extrabold">Ep (J)</th>
              <th className="p-2.5 font-extrabold">Ek (J)</th>
              <th className="p-2.5 font-extrabold">Em / W (J)</th>
              <th className="p-2.5 font-extrabold">Daya P (W)</th>
              <th className="p-2.5 font-extrabold">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {m3.records.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center text-[#64748B] p-4">
                  Belum ada data terekam. Ubah slider lalu tekan{' '}
                  <strong>&quot;Rekam Data ke Tabel&quot;</strong> minimal 3 kali!
                </td>
              </tr>
            ) : (
              m3.records.map((r, idx) => (
                <tr key={`${idx}-${r.em}`} className="border-t border-[#D8E1EE]">
                  <td className="p-2.5 tabular-nums">{idx + 1}</td>
                  <td className="p-2.5">
                    <span className="tabular-nums">{fmtNum(r.aktivitas, 1)} m/s</span> ({r.label})
                  </td>
                  <td className="p-2.5 tabular-nums">{r.massa} kg</td>
                  <td className="p-2.5 tabular-nums">{r.ketinggian} m</td>
                  <td className="p-2.5 tabular-nums">{r.waktu} s</td>
                  <td className="p-2.5 tabular-nums">{fmtNum(r.ep, 0)} J</td>
                  <td className="p-2.5 tabular-nums">{fmtNum(r.ek, 0)} J</td>
                  <td className="p-2.5 tabular-nums">{fmtNum(r.em, 0)} J</td>
                  <td className="p-2.5 tabular-nums">{fmtNum(r.daya, 1)} W</td>
                  <td className="p-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          misi3: {
                            ...p.misi3,
                            records: p.misi3.records.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="px-2.5 py-1 rounded border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] text-xs font-bold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h2 className="text-lg font-extrabold mb-3">Identifikasi Variabel &amp; Catatan Percobaan *</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="inpVarBebas">
            Variabel Bebas (yang kamu ubah) *
          </label>
          <input
            id="inpVarBebas"
            type="text"
            placeholder="Contoh: Kecepatan aktivitas (v) / Ketinggian (h)"
            value={m3.varBebas}
            onChange={(e) =>
              setState((p) => ({ ...p, misi3: { ...p.misi3, varBebas: e.target.value } }))
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="inpVarTerikat">
            Variabel Terikat (hasil yang diukur) *
          </label>
          <input
            id="inpVarTerikat"
            type="text"
            placeholder="Contoh: Energi Kinetik (Ek), Ep, Em, dan Daya (P)"
            value={m3.varTerikat}
            onChange={(e) =>
              setState((p) => ({ ...p, misi3: { ...p.misi3, varTerikat: e.target.value } }))
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="inpVarKontrol">
            Variabel Kontrol (yang dibuat tetap) *
          </label>
          <input
            id="inpVarKontrol"
            type="text"
            placeholder="Contoh: Percepatan gravitasi g = 10 m/s² atau massa beban"
            value={m3.varKontrol}
            onChange={(e) =>
              setState((p) => ({ ...p, misi3: { ...p.misi3, varKontrol: e.target.value } }))
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="inpCatatanLab">
            Catatan Pengamatan *
          </label>
          <input
            id="inpCatatanLab"
            type="text"
            placeholder="Contoh: Saat slider aktivitas dinaikkan, Ek naik tajam..."
            value={m3.catatanLab}
            onChange={(e) =>
              setState((p) => ({ ...p, misi3: { ...p.misi3, catatanLab: e.target.value } }))
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
          />
        </div>
      </div>

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1]"
        >
          Lanjut ke Olah Data (Misi 4) →
        </button>
      </div>
    </div>
  );
}

function Stage4({
  state,
  setState,
  chartCanvasRef,
  playSuccessChime,
  playErrorBeep,
  validationError,
  onPrev,
  onNext,
}: StageBaseProps & {
  chartCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  playSuccessChime: () => void;
  playErrorBeep: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const records = state.misi3.records;
  const firstRec = records[0];
  const maxEm = records.length ? Math.max(...records.map((r) => r.em)) : 0;
  const maxP = records.length ? Math.max(...records.map((r) => r.daya)) : 0;

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Misi 4 · Olah Data (Matematika)</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>Grafik Otomatis Data Simulasi</span>
        <span aria-hidden="true">·</span>
        <span>Analisis Pola &amp; Numerasi</span>
      </div>

      <div className="rounded-xl border border-[#D8E1EE] bg-white p-2.5 mb-4">
        <canvas
          ref={chartCanvasRef}
          width={760}
          height={320}
          className="w-full h-auto block"
          aria-label="Grafik batang perbandingan energi potensial, kinetik, dan mekanik dari data simulasi"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Jumlah Percobaan</div>
          <div className="text-lg font-extrabold tabular-nums">{records.length} Data</div>
        </div>
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Usaha/Em Tertinggi</div>
          <div className="text-lg font-extrabold tabular-nums">{fmtNum(maxEm, 0)} J</div>
        </div>
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Daya Tertinggi</div>
          <div className="text-lg font-extrabold tabular-nums">{fmtNum(maxP, 1)} W</div>
        </div>
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Status Grafik</div>
          <div className="text-sm font-extrabold text-[#047857]">Siap Masuk PDF</div>
        </div>
      </div>

      {firstRec && (
        <div className="rounded-xl border border-[#D8E1EE] bg-[#F8FAFC] p-4 mb-4 text-sm">
          <h2 className="text-base font-extrabold mb-1.5">
            Latihan Hitung dari Data Percobaan 1 Milikmu
          </h2>
          <p className="mb-2.5">
            Pada <strong>Percobaan 1</strong>, tercatat Ep ={' '}
            <span className="tabular-nums font-bold">{fmtNum(firstRec.ep, 0)} J</span> dan Ek ={' '}
            <span className="tabular-nums font-bold">{fmtNum(firstRec.ek, 0)} J</span>. Hitunglah
            total Energi Mekanik (Em = Ep + Ek) pada Percobaan 1 (dalam Joule):
          </p>
          <div className="flex flex-wrap gap-2.5 items-center">
            <input
              type="number"
              placeholder="Masukkan angka Joule"
              value={state.misi4.cekHitungEm}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  misi4: { ...p.misi4, cekHitungEm: e.target.value, cekHitungChecked: false },
                }))
              }
              className="min-h-[42px] px-3 py-1.5 rounded-lg border border-[#D8E1EE] bg-white tabular-nums text-sm w-[200px]"
            />
            <button
              type="button"
              onClick={() => {
                const ok = Math.abs(Number(state.misi4.cekHitungEm) - firstRec.em) <= 2;
                if (ok) playSuccessChime();
                else playErrorBeep();
                setState((p) => ({ ...p, misi4: { ...p.misi4, cekHitungChecked: true } }));
              }}
              className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
            >
              Periksa Hitungan
            </button>
          </div>
          {state.misi4.cekHitungChecked && (
            <p
              className={`mt-2 mb-0 font-bold ${
                Math.abs(Number(state.misi4.cekHitungEm) - firstRec.em) <= 2
                  ? 'text-[#047857]'
                  : 'text-[#DC2626]'
              }`}
            >
              {Math.abs(Number(state.misi4.cekHitungEm) - firstRec.em) <= 2
                ? `✓ Tepat! Em = ${fmtNum(firstRec.ep, 0)} + ${fmtNum(firstRec.ek, 0)} = ${fmtNum(firstRec.em, 0)} Joule.`
                : `✕ Belum tepat. Jumlahkan Ep (${fmtNum(firstRec.ep, 0)}) + Ek (${fmtNum(firstRec.ek, 0)}) = ${fmtNum(firstRec.em, 0)} Joule.`}
            </p>
          )}
        </div>
      )}

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="inpInterpretasi">
          Interpretasi Pola Data &amp; Grafik *
        </label>
        <span className="block text-xs text-[#475569] mb-1.5">
          Jelaskan bagaimana perubahan Aktivitas (v), Ketinggian (h), dan Waktu (t) memengaruhi besar
          Ep, Ek, Em, dan Daya (P) berdasarkan grafikmu!
        </span>
        <textarea
          id="inpInterpretasi"
          rows={3}
          placeholder="Berdasarkan grafik di atas, saya menemukan pola bahwa..."
          value={state.misi4.interpretasi}
          onChange={(e) =>
            setState((p) => ({ ...p, misi4: { ...p.misi4, interpretasi: e.target.value } }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali ke Lab Maya
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1]"
        >
          Lanjut ke Rancang Solusi (Misi 5) →
        </button>
      </div>
    </div>
  );
}

function Stage5({
  state,
  setState,
  playTone,
  validationError,
  showValidation,
  onPrev,
  onNext,
}: StageBaseProps & {
  playTone: (f: number, d?: number) => void;
  showValidation: (msg: string) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const m5 = state.misi5;
  const beratBeban = 600;
  const tinggiTruk = 1.5;
  const usahaAngkat = beratBeban * tinggiTruk;

  let km = 1;
  let paramLabel = '';
  if (m5.alatDipilih === 'bidang_miring') {
    km = m5.panjangPapan / tinggiTruk;
    paramLabel = `Panjang Papan Miring s = ${fmtNum(m5.panjangPapan, 1)} m (Tinggi bak h = 1,5 m)`;
  } else if (m5.alatDipilih === 'katrol_majemuk') {
    km = m5.jumlahKatrol;
    paramLabel = `Jumlah Tali Penahan Beban n = ${m5.jumlahKatrol} tali`;
  } else if (m5.alatDipilih === 'tuas') {
    km = m5.lenganKuasa / 0.8;
    paramLabel = `Lengan Kuasa lk = ${fmtNum(m5.lenganKuasa, 1)} m (Lengan Beban lb = 0,8 m)`;
  } else {
    km = 1.0;
    paramLabel = 'Katrol Tetap Tunggal (hanya mengubah arah gaya tarik ke bawah)';
  }

  const gayaKuasa = beratBeban / km;
  const memenuhiSyarat = gayaKuasa <= 200;

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Misi 5 · Rancang Solusi Rekayasa</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>Penerapan Pesawat Sederhana &amp; Energi Terbarukan</span>
        <span aria-hidden="true">·</span>
        <span>Target Gaya Kuasa ≤ 200 N</span>
      </div>

      <div className="rounded-xl border border-[#D8E1EE] bg-[#F8FAFC] p-4 mb-4 text-sm">
        <h2 className="text-base font-extrabold mb-1">Tantangan Bengkel Karya Jember</h2>
        <p className="m-0">
          Tim harus menaikkan peti biji kopi bermassa <strong>60 kg</strong> (berat{' '}
          <strong>w = 600 N</strong>) ke bak truk setinggi <strong>h = 1,5 meter</strong>. Tenaga
          dorong/tarik aman pekerja maksimal <strong>200 N</strong>. Rancanglah pesawat sederhana agar
          pekerjaan menjadi ringan (KM ≥ 3) serta pilih energi terbarukan untuk lampu &amp;
          pengering gudang!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <div className="mb-3.5">
            <label className="block text-sm font-bold mb-1" htmlFor="selAlat">
              1. Pilih Jenis Pesawat Sederhana *
            </label>
            <select
              id="selAlat"
              value={m5.alatDipilih}
              onChange={(e) => {
                playTone(500, 0.06);
                setState((p) => ({
                  ...p,
                  misi5: {
                    ...p.misi5,
                    alatDipilih: e.target.value as AppState['misi5']['alatDipilih'],
                  },
                }));
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
            >
              <option value="bidang_miring">Bidang Miring (Papan Tanjakan)</option>
              <option value="katrol_majemuk">Katrol Majemuk (Takal)</option>
              <option value="tuas">Pengungkit / Tuas</option>
              <option value="katrol_tetap">Katrol Tetap Tunggal</option>
            </select>
          </div>

          {m5.alatDipilih === 'bidang_miring' && (
            <div className="rounded-xl border border-[#D8E1EE] bg-[#EDF2F8] p-3 mb-3.5">
              <div className="flex justify-between items-baseline mb-1">
                <label className="text-sm font-bold" htmlFor="sldPapan">
                  Atur Panjang Papan Bidang Miring (s)
                </label>
                <span className="text-sm font-extrabold tabular-nums text-[#0369A1]">
                  {fmtNum(m5.panjangPapan, 1)} m
                </span>
              </div>
              <input
                id="sldPapan"
                type="range"
                min={1.5}
                max={6.0}
                step={0.5}
                value={m5.panjangPapan}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    misi5: { ...p.misi5, panjangPapan: Number(e.target.value) },
                  }))
                }
                className="w-full h-7 accent-[#0284C7] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>1,5 m (Curam)</span>
                <span>3,5 m</span>
                <span>6,0 m (Landai)</span>
              </div>
            </div>
          )}

          {m5.alatDipilih === 'katrol_majemuk' && (
            <div className="rounded-xl border border-[#D8E1EE] bg-[#EDF2F8] p-3 mb-3.5">
              <div className="flex justify-between items-baseline mb-1">
                <label className="text-sm font-bold" htmlFor="sldKatrol">
                  Atur Jumlah Tali Penahan Beban (n)
                </label>
                <span className="text-sm font-extrabold tabular-nums text-[#0369A1]">
                  {m5.jumlahKatrol} tali
                </span>
              </div>
              <input
                id="sldKatrol"
                type="range"
                min={2}
                max={5}
                step={1}
                value={m5.jumlahKatrol}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    misi5: { ...p.misi5, jumlahKatrol: Number(e.target.value) },
                  }))
                }
                className="w-full h-7 accent-[#0284C7] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>2 tali</span>
                <span>3 tali</span>
                <span>5 tali</span>
              </div>
            </div>
          )}

          {m5.alatDipilih === 'tuas' && (
            <div className="rounded-xl border border-[#D8E1EE] bg-[#EDF2F8] p-3 mb-3.5">
              <div className="flex justify-between items-baseline mb-1">
                <label className="text-sm font-bold" htmlFor="sldTuas">
                  Atur Panjang Lengan Kuasa (lk)
                </label>
                <span className="text-sm font-extrabold tabular-nums text-[#0369A1]">
                  {fmtNum(m5.lenganKuasa, 1)} m
                </span>
              </div>
              <input
                id="sldTuas"
                type="range"
                min={0.8}
                max={4.0}
                step={0.2}
                value={m5.lenganKuasa}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    misi5: { ...p.misi5, lenganKuasa: Number(e.target.value) },
                  }))
                }
                className="w-full h-7 accent-[#0284C7] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>0,8 m</span>
                <span>2,4 m</span>
                <span>4,0 m</span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="selEnergi">
              2. Pilih Sumber Energi Terbarukan Gudang Jember *
            </label>
            <select
              id="selEnergi"
              value={m5.energiTerbarukan}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  misi5: {
                    ...p.misi5,
                    energiTerbarukan: e.target.value as AppState['misi5']['energiTerbarukan'],
                  },
                }))
              }
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
            >
              <option value="mikrohidro">PLTMH (Mikrohidro aliran sungai lereng Argopuro)</option>
              <option value="surya">PLTS (Panel Surya di atap gudang kopi)</option>
              <option value="biomassa">Biomassa (Pemanfaatan limbah kulit kopi kering)</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-[#D8E1EE] bg-white p-4 text-center">
          <svg
            viewBox="0 0 320 155"
            className="w-full max-w-[340px] mx-auto"
            aria-label="Skema pesawat sederhana pilihanmu"
          >
            <rect x="0" y="130" width="320" height="25" fill="#E2E8F0" />
            {m5.alatDipilih === 'bidang_miring' ? (
              <>
                <rect x="235" y="75" width="75" height="55" rx="6" fill="#0284C7" />
                <text x="272" y="106" fill="#fff" fontSize="11" fontWeight="bold" textAnchor="middle">
                  Bak 1,5m
                </text>
                <polygon
                  points={`${235 - Math.min(205, m5.panjangPapan * 34)},130 235,130 235,75`}
                  fill="#FDE68A"
                  stroke="#D97706"
                  strokeWidth="2.5"
                />
                <rect
                  x={235 - Math.min(185, m5.panjangPapan * 25)}
                  y="86"
                  width="34"
                  height="24"
                  rx="4"
                  fill="#B45309"
                  transform={`rotate(-14 ${235 - Math.min(185, m5.panjangPapan * 25)} 98)`}
                />
              </>
            ) : m5.alatDipilih === 'katrol_majemuk' || m5.alatDipilih === 'katrol_tetap' ? (
              <>
                <rect x="80" y="14" width="160" height="10" rx="4" fill="#475569" />
                <circle cx="160" cy="40" r="14" fill="#0284C7" stroke="#0F172A" strokeWidth="2" />
                {m5.alatDipilih === 'katrol_majemuk' && (
                  <circle cx="160" cy="82" r="12" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />
                )}
                <line x1="148" y1="24" x2="148" y2="95" stroke="#334155" strokeWidth="2" />
                <line x1="172" y1="40" x2="215" y2="105" stroke="#EA580C" strokeWidth="2.5" />
                <rect x="138" y="96" width="44" height="30" rx="5" fill="#B45309" />
                <text x="160" y="115" fill="#fff" fontSize="10" fontWeight="bold" textAnchor="middle">
                  600 N
                </text>
              </>
            ) : (
              <>
                <polygon points="105,130 120,104 135,130" fill="#475569" />
                <line
                  x1="55"
                  y1="112"
                  x2={120 + Math.min(165, m5.lenganKuasa * 40)}
                  y2="92"
                  stroke="#D97706"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <rect x="50" y="84" width="34" height="26" rx="4" fill="#B45309" />
                <text x="67" y="100" fill="#fff" fontSize="9" fontWeight="bold" textAnchor="middle">
                  600N
                </text>
              </>
            )}
          </svg>
          <p className="text-xs text-[#475569] my-2">{paramLabel}</p>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-2">
              <div className="text-[11px] font-bold text-[#475569]">Keuntungan (KM)</div>
              <div className="text-base font-extrabold tabular-nums">{fmtNum(km, 2)}×</div>
            </div>
            <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-2">
              <div className="text-[11px] font-bold text-[#475569]">Gaya Kuasa (Fk)</div>
              <div
                className={`text-base font-extrabold tabular-nums ${
                  memenuhiSyarat ? 'text-[#047857]' : 'text-[#DC2626]'
                }`}
              >
                {fmtNum(gayaKuasa, 1)} N
              </div>
            </div>
            <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-2">
              <div className="text-[11px] font-bold text-[#475569]">Usaha Total (W)</div>
              <div className="text-base font-extrabold tabular-nums">{usahaAngkat} J</div>
            </div>
          </div>
          <div
            className={`mt-3 p-2.5 rounded-lg border text-left text-xs font-semibold ${
              memenuhiSyarat
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
            }`}
          >
            {memenuhiSyarat
              ? `✓ Memenuhi Syarat! Gaya pekerja (${fmtNum(gayaKuasa, 1)} N ≤ 200 N) cukup ringan, dengan Usaha tetap 900 J.`
              : '✕ Belum memenuhi syarat (gaya > 200 N). Ubah jenis alat atau perbesar ukuran agar KM ≥ 3!'}
          </div>
        </div>
      </div>

      <div className="mt-4 mb-3">
        <label className="block text-sm font-bold mb-1" htmlFor="inpAlasan5">
          3. Alasan Ilmiah Rancangan &amp; Sumber Energi *
        </label>
        <span className="block text-xs text-[#475569] mb-1.5">
          Mengapa pesawat sederhana pilihanmu membuat beban terasa lebih ringan padahal usaha
          totalnya tetap 900 J? Dan mengapa energi terbarukan pilihanmu cocok untuk Jember?
        </span>
        <textarea
          id="inpAlasan5"
          rows={3}
          placeholder="Alasan rancangan saya adalah..."
          value={m5.alasanDesain}
          onChange={(e) =>
            setState((p) => ({ ...p, misi5: { ...p.misi5, alasanDesain: e.target.value } }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="inpPrediksi5">
          4. Prediksi Hasil Penerapan di Lapangan *
        </label>
        <textarea
          id="inpPrediksi5"
          rows={3}
          placeholder="Jika rancangan ini diterapkan di gudang kopi Jember, maka..."
          value={m5.prediksiHasil}
          onChange={(e) =>
            setState((p) => ({ ...p, misi5: { ...p.misi5, prediksiHasil: e.target.value } }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali
        </button>
        <button
          type="button"
          onClick={() => {
            if (!memenuhiSyarat) {
              return showValidation(
                'Rancangan pesawat sederhanamu belum memenuhi syarat aman (Gaya Kuasa harus ≤ 200 N / KM ≥ 3). Sesuaikan alat atau parameternya!',
              );
            }
            if (m5.alasanDesain.trim().length < 15) {
              return showValidation('Tuliskan alasan ilmiah rancangan minimal 15 karakter.');
            }
            if (m5.prediksiHasil.trim().length < 10) {
              return showValidation('Tuliskan prediksi hasil penerapan minimal 10 karakter.');
            }
            onNext();
          }}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1]"
        >
          Lanjut ke Simpulan (Misi 6) →
        </button>
      </div>
    </div>
  );
}

function Stage6({
  state,
  setState,
  validationError,
  onPrev,
  onNext,
}: StageBaseProps & { onPrev: () => void; onNext: () => void }) {
  const m6 = state.misi6;
  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Misi 6 · Simpulkan &amp; Refleksi</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>Evaluasi Hipotesis Awal</span>
        <span aria-hidden="true">·</span>
        <span>Keterkaitan Kehidupan Sehari-hari</span>
      </div>

      <div className="rounded-xl border border-[#D8E1EE] bg-[#F8FAFC] p-4 mb-4 text-sm">
        <strong>Mengingat Dugaan Awalmu di Misi 1:</strong>
        <p className="mt-1.5 mb-0 text-[#475569]">&quot;{state.misi1.hipotesis}&quot;</p>
      </div>

      <div className="mb-3.5">
        <label className="block text-sm font-bold mb-1" htmlFor="inpKesimpulan6">
          1. Kesimpulan Terhadap Dugaan Awal &amp; Hasil Lab Maya *
        </label>
        <span className="block text-xs text-[#475569] mb-1.5">
          Apakah dugaan awalmu terbukti? Jelaskan hubungan Usaha, Daya, Ep, Ek, dan kekekalan energi
          berdasarkan percobaan!
        </span>
        <textarea
          id="inpKesimpulan6"
          rows={3}
          placeholder="Berdasarkan percobaan Lab Maya, dugaan awal saya..."
          value={m6.kesimpulanHipotesis}
          onChange={(e) =>
            setState((p) => ({
              ...p,
              misi6: { ...p.misi6, kesimpulanHipotesis: e.target.value },
            }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <div className="mb-3.5">
        <label className="block text-sm font-bold mb-1" htmlFor="inpHarian6">
          2. Contoh Penerapan di Rumah / Lingkungan Jember *
        </label>
        <span className="block text-xs text-[#475569] mb-1.5">
          Sebutkan 1 contoh nyata Usaha/Energi/Pesawat Sederhana yang sering kamu temui di rumah,
          sekolah (SMPN 10 Jember), atau lingkungan sekitar!
        </span>
        <textarea
          id="inpHarian6"
          rows={3}
          placeholder="Contoh di sekitar saya adalah..."
          value={m6.kaitanHarian}
          onChange={(e) =>
            setState((p) => ({ ...p, misi6: { ...p.misi6, kaitanHarian: e.target.value } }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <div className="mb-3.5">
        <label className="block text-sm font-bold mb-1" htmlFor="selPaham6">
          3. Tingkat Pemahamanmu Saat Ini
        </label>
        <select
          id="selPaham6"
          value={m6.pemahamanDiri}
          onChange={(e) =>
            setState((p) => ({ ...p, misi6: { ...p.misi6, pemahamanDiri: e.target.value } }))
          }
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        >
          <option value="sangat_paham">Sangat Paham dan Siap Mengerjakan Evaluasi</option>
          <option value="paham">Cukup Paham Konsep Utama</option>
          <option value="perlu_latihan">Masih Perlu Latihan Hitungan Rumus</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="inpRefleksi6">
          4. Refleksi Diri Siswa *
        </label>
        <span className="block text-xs text-[#475569] mb-1.5">
          Hal apa yang paling berkesan dari misi ini dan hal apa yang masih ingin kamu pelajari lebih
          lanjut?
        </span>
        <textarea
          id="inpRefleksi6"
          rows={3}
          placeholder="Hari ini saya belajar bahwa..."
          value={m6.refleksi}
          onChange={(e) =>
            setState((p) => ({ ...p, misi6: { ...p.misi6, refleksi: e.target.value } }))
          }
          className="w-full p-3 rounded-lg border border-[#D8E1EE] bg-white text-sm"
        />
      </div>

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1]"
        >
          Lanjut ke Evaluasi Akhir (Misi 7) →
        </button>
      </div>
    </div>
  );
}

function Stage7({
  state,
  setState,
  playTone,
  playSuccessChime,
  launchConfetti,
  validationError,
  showValidation,
  onPrev,
  onNext,
}: StageBaseProps & {
  playTone: (f: number, d?: number) => void;
  playSuccessChime: () => void;
  launchConfetti: () => void;
  showValidation: (msg: string) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const m7 = state.misi7;
  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Misi 7 · Evaluasi Akhir</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>5 Soal Pemahaman &amp; Hitungan</span>
        <span aria-hidden="true">·</span>
        <span>Umpan Balik Pembahasan Otomatis</span>
      </div>

      <div className="space-y-4">
        {APP_CONFIG.misi7Evaluasi.map((q) => {
          const chosen = m7.answers[q.id];
          const hintLvl = m7.hintsUsed[q.id] || 0;
          const isSubmitted = m7.submitted;
          const isOk = chosen === q.correctIndex;
          return (
            <div key={q.id} className="rounded-xl border border-[#D8E1EE] bg-white p-4">
              <p className="font-bold text-sm mt-0 mb-3">{q.question}</p>
              <div className="flex flex-col gap-2">
                {q.options.map((opt, idx) => {
                  const isSel = chosen === idx;
                  let cls = 'bg-white border-[#D8E1EE] shadow-[0_2px_0_#C5D2E3] hover:bg-[#F8FAFC]';
                  if (isSubmitted) {
                    if (idx === q.correctIndex)
                      cls = 'bg-[#ECFDF5] border-[#059669] text-[#065F46] font-bold';
                    else if (isSel) cls = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                  } else if (isSel) {
                    cls = 'bg-[#EFF6FF] border-[#0284C7] shadow-[0_2px_0_#0284C7] font-bold';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isSubmitted}
                      onClick={() => {
                        if (isSubmitted) return;
                        playTone(520, 0.05);
                        setState((p) => ({
                          ...p,
                          misi7: { ...p.misi7, answers: { ...p.misi7.answers, [q.id]: idx } },
                        }));
                      }}
                      className={`flex items-start gap-3 w-full p-3 rounded-xl border text-left text-sm cursor-pointer ${cls}`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md inline-flex items-center justify-center text-xs font-extrabold shrink-0 ${
                          isSel ? 'bg-[#0284C7] text-white' : 'bg-[#EDF2F8] text-[#0F172A]'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {!isSubmitted ? (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (hintLvl < 2) {
                        playTone(600, 0.07);
                        setState((p) => ({
                          ...p,
                          misi7: {
                            ...p.misi7,
                            hintsUsed: { ...p.misi7.hintsUsed, [q.id]: hintLvl + 1 },
                          },
                        }));
                      }
                    }}
                    className="min-h-[36px] px-3 rounded-lg border border-[#D8E1EE] bg-[#F8FAFC] text-xs font-bold cursor-pointer"
                  >
                    {hintLvl === 0
                      ? 'Minta Petunjuk 1'
                      : hintLvl === 1
                        ? 'Minta Petunjuk 2'
                        : 'Petunjuk Terbuka'}
                  </button>
                  {hintLvl >= 1 && (
                    <p className="mt-2 mb-0 text-xs text-[#0369A1]">
                      <strong>Petunjuk 1:</strong> {q.hint1}
                    </p>
                  )}
                  {hintLvl >= 2 && (
                    <p className="mt-1 mb-0 text-xs text-[#C2410C]">
                      <strong>Petunjuk 2:</strong> {q.hint2}
                    </p>
                  )}
                </div>
              ) : (
                <div
                  className={`mt-3 p-3 rounded-lg border text-sm ${
                    isOk
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      : 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
                  }`}
                >
                  <strong>
                    {isOk ? '✓ Jawabanmu Benar (+20 poin)' : '✕ Jawabanmu Belum Tepat'}
                  </strong>
                  <br />
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {m7.submitted ? (
        <div className="mt-4 p-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] font-bold">
          Skor Evaluasi Akhirmu: <span className="tabular-nums">{m7.score} / 100</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            const allAnswered = APP_CONFIG.misi7Evaluasi.every(
              (q) => m7.answers[q.id] !== undefined,
            );
            if (!allAnswered) {
              return showValidation('Jawab seluruh 5 soal evaluasi sebelum mengirim nilai.');
            }
            const correctCount = APP_CONFIG.misi7Evaluasi.filter(
              (q) => m7.answers[q.id] === q.correctIndex,
            ).length;
            const score = correctCount * 20;
            playSuccessChime();
            launchConfetti();
            setState((p) => ({
              ...p,
              points: p.points + Math.round(score / 2),
              misi7: { ...p.misi7, submitted: true, score },
            }));
          }}
          className="btn-3d mt-4 bg-[#059669] text-white border-[#047857] shadow-[0_4px_0_#047857]"
        >
          Kirim &amp; Nilai Evaluasi
        </button>
      )}

      <ValidationBanner msg={validationError} />

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali
        </button>
        <button
          type="button"
          disabled={!m7.submitted}
          onClick={onNext}
          className="btn-3d bg-[#0284C7] text-white border-[#0369A1] shadow-[0_4px_0_#0369A1]"
        >
          Lihat Rekap &amp; Unduh PDF →
        </button>
      </div>
    </div>
  );
}

function Stage8({
  state,
  chartCanvasRef,
  onPrev,
  onDownloadPdf,
}: {
  state: AppState;
  chartCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  onPrev: () => void;
  onDownloadPdf: () => void;
}) {
  const level = getMechanicLevel(state);
  const unlockedCount = state.completedStages.length;

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-1">Rekap Hasil Belajar, Lencana &amp; Unduh PDF</h1>
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569] mb-4">
        <span>
          {state.identitas.nama} ({state.identitas.kelas} · Absen {state.identitas.absen})
        </span>
        <span aria-hidden="true">·</span>
        <span>{APP_CONFIG.sekolah}</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Level Akhir</div>
          <div className="text-sm font-extrabold text-[#0369A1]">{level}</div>
        </div>
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Skor Evaluasi</div>
          <div className="text-lg font-extrabold tabular-nums text-[#047857]">
            {state.misi7.score} / 100
          </div>
        </div>
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Total Poin &amp; Bintang</div>
          <div className="text-lg font-extrabold tabular-nums">
            {state.points} pts · {state.stars} ★
          </div>
        </div>
        <div className="rounded-lg border border-[#D8E1EE] bg-[#EDF2F8] p-3">
          <div className="text-xs font-bold text-[#475569]">Lencana Terbuka</div>
          <div className="text-lg font-extrabold tabular-nums">
            {Math.min(8, unlockedCount)} / 8
          </div>
        </div>
      </div>

      <h2 className="text-lg font-extrabold mb-3">Koleksi Lencana Misi</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {APP_CONFIG.badges.map((b) => {
          const isUnlocked = state.completedStages.includes(b.id);
          return (
            <div
              key={b.id}
              className={`rounded-xl border p-3.5 text-center ${
                isUnlocked
                  ? 'border-[#FCD34D] shadow-[0_3px_0_#FDE68A]'
                  : 'border-[#D8E1EE] bg-[#EDF2F8] opacity-55'
              }`}
              style={
                isUnlocked
                  ? { background: 'linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 100%)' }
                  : undefined
              }
            >
              <div className="text-2xl mb-1" aria-hidden="true">
                {isUnlocked ? '★' : '○'}
              </div>
              <div className="font-extrabold text-sm">{b.name}</div>
              <div className="text-xs text-[#475569] mt-1">{b.desc}</div>
            </div>
          );
        })}
      </div>

      <div
        className="fixed -left-[9999px] -top-[9999px] invisible pointer-events-none"
        aria-hidden="true"
      >
        <canvas ref={chartCanvasRef} width={760} height={320} />
      </div>

      <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-base font-extrabold mb-1 text-[#065F46]">
            Unduh Laporan LKPD Resmi (PDF)
          </h2>
          <p className="m-0 text-sm text-[#065F46]">
            Berisi identitas, seluruh jawaban Misi 1–7, tabel Data Simulasi, grafik Lab Maya, skor,
            dan lencana.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onDownloadPdf}
            className="btn-3d bg-[#059669] text-white border-[#047857] shadow-[0_4px_0_#047857]"
          >
            Unduh LKPD PDF
          </button>
          <a
            href="/lkpd-usaha-energi-smpn10jember.html"
            download="LKPD_Usaha_Energi_SMPN10Jember.html"
            className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3] no-underline text-sm"
          >
            Unduh Versi HTML Mandiri
          </a>
        </div>
      </div>

      <div className="rounded-xl border border-[#D8E1EE] bg-[#F8FAFC] p-4">
        <h3 className="text-sm font-extrabold mb-1.5">Fakta Sains &amp; Sumber Rujukan</h3>
        <ul className="m-0 pl-5 text-xs text-[#475569] space-y-1">
          {APP_CONFIG.sumberRujukan.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-[#D8E1EE]">
        <button
          type="button"
          onClick={onPrev}
          className="btn-3d bg-white text-[#0F172A] border-[#D8E1EE] shadow-[0_3px_0_#C5D2E3]"
        >
          ← Kembali ke Evaluasi
        </button>
        <span className="text-sm text-[#475569]">
          Serahkan file PDF hasil unduhan kepada guru IPA-mu.
        </span>
      </div>
    </div>
  );
}
