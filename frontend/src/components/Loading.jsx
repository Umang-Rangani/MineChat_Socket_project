import React from "react";

export default function Loading({
  text = "Loading...",
  subText = "Please wait while we prepare everything.",
  fullScreen = false,
  className = "",
}) {
  return (
    <div
      className={`flex w-full items-center justify-center ${
        fullScreen ? "min-h-screen" : "min-h-[260px] h-full"
      } ${className}`}
      role="status"
      aria-label={text}
    >
      <style>{`
        @keyframes loaderOrbit {
          from { transform: rotateX(65deg) rotateZ(0deg); }
          to { transform: rotateX(65deg) rotateZ(360deg); }
        }

        @keyframes loaderReverse {
          from { transform: rotateY(65deg) rotateZ(360deg); }
          to { transform: rotateY(65deg) rotateZ(0deg); }
        }

        @keyframes loaderFloat {
          0%, 100% { transform: translateY(0) rotateY(-12deg) rotateX(12deg); }
          50% { transform: translateY(-9px) rotateY(12deg) rotateX(-12deg); }
        }

        @keyframes loaderPulse {
          0%, 100% { opacity: .45; transform: scale(.85); }
          50% { opacity: .9; transform: scale(1.1); }
        }

        @keyframes loaderDot {
          0%, 80%, 100% { transform: translateY(0); opacity: .4; }
          40% { transform: translateY(-5px); opacity: 1; }
        }

        .loader-orbit-one {
          animation: loaderOrbit 5s linear infinite;
        }

        .loader-orbit-two {
          animation: loaderReverse 4s linear infinite;
        }

        .loader-float {
          animation: loaderFloat 2.5s ease-in-out infinite;
        }

        .loader-pulse {
          animation: loaderPulse 2s ease-in-out infinite;
        }

        .loader-dot {
          animation: loaderDot 1.2s ease-in-out infinite;
        }

        .loader-dot:nth-child(2) { animation-delay: .15s; }
        .loader-dot:nth-child(3) { animation-delay: .3s; }
      `}</style>

      <div className="flex flex-col items-center">
        {/* 3D LOADER */}
        <div className="relative flex size-36 items-center justify-center">
          {/* Background Glow */}
          <div className="loader-pulse absolute size-24 rounded-full bg-[#00a884]/15 blur-2xl" />

          {/* Outer Orbit */}
          <div className="loader-orbit-one absolute size-32 rounded-full border-[2px] border-dashed border-[#00a884]/40" />

          {/* Inner Orbit */}
          <div className="loader-orbit-two absolute size-24 rounded-full border-2 border-[#25d6a2]/50" />

          {/* Orbit Dots */}
          <div className="absolute left-2 top-8 size-3 rounded-full bg-[#00a884] shadow-[0_0_12px_#00a884]" />
          <div className="absolute bottom-5 right-4 size-2.5 rounded-full bg-[#25d6a2] shadow-[0_0_12px_#25d6a2]" />

          {/* 3D Center Cube */}
          <div className="loader-float relative z-10 flex size-[62px] items-center justify-center rounded-[20px] border border-white/30 bg-gradient-to-br from-[#25d6a2] via-[#00a884] to-[#007e68] shadow-[0_12px_30px_rgba(0,168,132,0.35)]">
            <div className="absolute inset-[5px] rounded-[15px] border border-white/25" />

            <svg
              viewBox="0 0 40 40"
              className="relative size-9 drop-shadow-md"
              fill="none"
            >
              <path
                d="M20 5L34 13V28L20 36L6 28V13L20 5Z"
                stroke="white"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M6 13L20 21L34 13M20 21V36"
                stroke="white"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M20 5V21"
                stroke="white"
                strokeWidth="1.5"
                opacity=".65"
              />
            </svg>
          </div>
        </div>

        {/* LOADING TEXT */}
        <div className="mt-3 text-center">
          <h3 className="text-base font-bold tracking-wide text-[#111b21]">
            {text}
          </h3>

          <p className="mt-1 text-xs text-[#8696a0]">{subText}</p>

          {/* Animated Dots */}
          <div className="mt-3 flex items-center justify-center gap-1.5">
            <span className="loader-dot size-1.5 rounded-full bg-[#00a884]" />
            <span className="loader-dot size-1.5 rounded-full bg-[#00a884]" />
            <span className="loader-dot size-1.5 rounded-full bg-[#00a884]" />
          </div>
        </div>
      </div>
    </div>
  );
}
