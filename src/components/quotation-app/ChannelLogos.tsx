import React from "react";

export function ChannelLogo({
  channelKey,
  className = "w-10 h-10",
}: {
  channelKey: string;
  className?: string;
}) {
  switch (channelKey) {
    case "metaWhatsapp":
      // WhatsApp Business Official Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#wa-grad)" />
          <defs>
            <linearGradient id="wa-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#25D366" />
              <stop offset="1" stopColor="#128C7E" />
            </linearGradient>
          </defs>
          <path
            d="M24 11C16.82 11 11 16.82 11 24C11 26.68 11.82 29.17 13.22 31.25L12 37L17.93 35.81C19.92 36.89 21.89 37 24 37C31.18 37 37 31.18 37 24C37 16.82 31.18 11 24 11Z"
            fill="white"
            fillOpacity="0.25"
          />
          <path
            d="M34.5 24C34.5 18.2 29.8 13.5 24 13.5C18.2 13.5 13.5 18.2 13.5 24C13.5 26.17 14.16 28.18 15.3 29.86L14.25 34.5L19.03 33.53C20.57 34.37 22.23 34.5 24 34.5C29.8 34.5 34.5 29.8 34.5 24Z"
            fill="white"
          />
          <path
            d="M28.4 26.7C28.18 26.59 27.08 26.05 26.88 25.98C26.68 25.9 26.53 25.86 26.39 26.08C26.24 26.3 25.83 26.81 25.7 26.96C25.58 27.11 25.46 27.12 25.24 27.01C25.02 26.9 24.1 26.6 23.01 25.63C22.16 24.87 21.58 23.94 21.41 23.65C21.25 23.36 21.4 23.2 21.51 23.09C21.61 22.99 21.73 22.83 21.85 22.69C21.97 22.54 22.01 22.43 22.08 22.29C22.16 22.14 22.12 22.02 22.07 21.91C22.01 21.8 21.57 20.73 21.39 20.29C21.21 19.86 21.03 19.92 20.89 19.91C20.76 19.9 20.61 19.9 20.47 19.9C20.32 19.9 20.08 19.96 19.88 20.17C19.67 20.39 19.09 20.93 19.09 22.04C19.09 23.15 19.9 24.21 20.01 24.36C20.12 24.51 21.59 26.77 23.85 27.74C24.39 27.97 24.81 28.11 25.13 28.22C25.67 28.39 26.16 28.36 26.55 28.3C26.98 28.24 27.88 27.76 28.07 27.23C28.25 26.7 28.25 26.25 28.2 26.16C28.14 26.07 28.02 26.02 27.8 25.91L28.4 26.7Z"
            fill="#128C7E"
          />
        </svg>
      );

    case "bulkSms":
      // Promotional Bulk SMS Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#sms-grad)" />
          <defs>
            <linearGradient id="sms-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3B82F6" />
              <stop offset="1" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <path
            d="M13 16C13 14.3431 14.3431 13 16 13H32C33.6569 13 35 14.3431 35 16V27C35 28.6569 33.6569 30 32 30H20L14.7 34.5C14.15 34.97 13 34.58 13 33.85V16Z"
            fill="white"
          />
          <circle cx="19" cy="21.5" r="2" fill="#1D4ED8" />
          <circle cx="24" cy="21.5" r="2" fill="#1D4ED8" />
          <circle cx="29" cy="21.5" r="2" fill="#1D4ED8" />
        </svg>
      );

    case "otpSms":
      // Transactional OTP SMS Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#otp-grad)" />
          <defs>
            <linearGradient id="otp-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
          {/* Shield Base */}
          <path
            d="M24 12L34 16.5V23.5C34 29.5 29.8 35.1 24 36.5C18.2 35.1 14 29.5 14 23.5V16.5L24 12Z"
            fill="white"
          />
          {/* Key icon inside shield */}
          <path
            d="M26 21C26 22.86 24.74 24.42 23 24.87V30H25V32H21V24.87C19.26 24.42 18 22.86 18 21C18 18.79 19.79 17 22 17C24.21 17 26 18.79 26 21ZM22 19C20.9 19 20 19.9 20 21C20 22.1 20.9 23 22 23C23.1 23 24 22.1 24 21C24 19.9 23.1 19 22 19Z"
            fill="#D97706"
          />
          <path
            d="M28.5 25.5L30.5 27.5L33.5 24.5"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "rcs":
      // Google RCS Business Messaging Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#rcs-grad)" />
          <defs>
            <linearGradient id="rcs-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4285F4" />
              <stop offset="1" stopColor="#1A73E8" />
            </linearGradient>
          </defs>
          {/* Rich Card Shape */}
          <rect x="13" y="14" width="22" height="20" rx="4" fill="white" />
          {/* Carousel image bar */}
          <rect x="15" y="16" width="18" height="8" rx="2" fill="#E8F0FE" />
          <path d="M19 21L22 18L26 22L29 19L31 21" stroke="#1A73E8" strokeWidth="1.5" strokeLinecap="round" />
          {/* CTA Action button pill */}
          <rect x="15" y="27" width="18" height="4" rx="2" fill="#1A73E8" />
          {/* Lightning badge */}
          <circle cx="34" cy="14" r="5" fill="#FBBC04" />
          <path d="M34.5 11L32 14.5H34L33.5 17L36 13.5H34L34.5 11Z" fill="#7C2D12" />
        </svg>
      );

    case "virtualWhatsapp":
      // Virtual WhatsApp Bot Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#vwa-grad)" />
          <defs>
            <linearGradient id="vwa-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#14B8A6" />
              <stop offset="1" stopColor="#0F766E" />
            </linearGradient>
          </defs>
          {/* Bot Antenna */}
          <circle cx="24" cy="14" r="2" fill="white" />
          <line x1="24" y1="14" x2="24" y2="17" stroke="white" strokeWidth="2" />
          {/* Bot Head / Speech Bubble */}
          <rect x="14" y="17" width="20" height="16" rx="6" fill="white" />
          <path d="M18 33L15 36V33H18Z" fill="white" />
          {/* Bot Eyes */}
          <rect x="18" y="22" width="4" height="4" rx="1" fill="#0F766E" />
          <rect x="26" y="22" width="4" height="4" rx="1" fill="#0F766E" />
          {/* Bot Smile */}
          <path d="M21 28C22 29 26 29 27 28" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "cpaas":
      // CPaaS Omni-Channel Network Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#cpaas-grad)" />
          <defs>
            <linearGradient id="cpaas-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8B5CF6" />
              <stop offset="1" stopColor="#5B21B6" />
            </linearGradient>
          </defs>
          {/* Central Hub */}
          <circle cx="24" cy="24" r="5" fill="white" />
          {/* Outer Connected Nodes */}
          <circle cx="16" cy="17" r="3" fill="#DDD6FE" />
          <circle cx="32" cy="17" r="3" fill="#DDD6FE" />
          <circle cx="16" cy="31" r="3" fill="#DDD6FE" />
          <circle cx="32" cy="31" r="3" fill="#DDD6FE" />
          {/* Connecting data lines */}
          <line x1="16" y1="17" x2="24" y2="24" stroke="white" strokeWidth="1.8" />
          <line x1="32" y1="17" x2="24" y2="24" stroke="white" strokeWidth="1.8" />
          <line x1="16" y1="31" x2="24" y2="24" stroke="white" strokeWidth="1.8" />
          <line x1="32" y1="31" x2="24" y2="24" stroke="white" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="2.5" fill="#5B21B6" />
        </svg>
      );

    case "ivr":
      // Cloud IVR Telephony Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#ivr-grad)" />
          <defs>
            <linearGradient id="ivr-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F43F5E" />
              <stop offset="1" stopColor="#BE123C" />
            </linearGradient>
          </defs>
          {/* Headset Arc */}
          <path
            d="M16 25C16 19.5 20 15 24 15C28 15 32 19.5 32 25"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Ear pads */}
          <rect x="14" y="24" width="4" height="7" rx="2" fill="white" />
          <rect x="30" y="24" width="4" height="7" rx="2" fill="white" />
          {/* Microphone boom */}
          <path d="M31 29L27 34H24" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <circle cx="23" cy="34" r="1.5" fill="#FDE047" />
        </svg>
      );

    case "obd":
      // Outbound Voice OBD Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#obd-grad)" />
          <defs>
            <linearGradient id="obd-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F97316" />
              <stop offset="1" stopColor="#C2410C" />
            </linearGradient>
          </defs>
          {/* Megaphone Cone */}
          <path
            d="M16 21V27H19L26 33V15L19 21H16Z"
            fill="white"
          />
          <path d="M19 27L20 34H18L17 27" fill="white" />
          {/* Sound wave arcs */}
          <path d="M29 19C31 21 31 27 29 29" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M33 16C36 19 36 29 33 32" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case "email":
      // Transactional Corporate Email Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#email-grad)" />
          <defs>
            <linearGradient id="email-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0EA5E9" />
              <stop offset="1" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          {/* Envelope Body */}
          <rect x="13" y="16" width="22" height="16" rx="3" fill="white" />
          {/* Fold lines */}
          <path d="M13 18L24 26L35 18" stroke="#0369A1" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 30L20 23" stroke="#0EA5E9" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M35 30L28 23" stroke="#0EA5E9" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case "smpp":
      // SMPP Protocol Telecom Bind Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#smpp-grad)" />
          <defs>
            <linearGradient id="smpp-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#475569" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          {/* Server Rack Units */}
          <rect x="14" y="15" width="20" height="7" rx="2" fill="white" />
          <circle cx="18" cy="18.5" r="1.5" fill="#10B981" />
          <circle cx="22" cy="18.5" r="1.5" fill="#38BDF8" />
          <line x1="26" y1="18.5" x2="31" y2="18.5" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />

          <rect x="14" y="26" width="20" height="7" rx="2" fill="white" />
          <circle cx="18" cy="29.5" r="1.5" fill="#10B981" />
          <circle cx="22" cy="29.5" r="1.5" fill="#38BDF8" />
          <line x1="26" y1="29.5" x2="31" y2="29.5" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />

          {/* Connection Bridge */}
          <path d="M28 22V26" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "mca":
      // Missed Call Alert (MCA) Logo
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="48" rx="12" fill="url(#mca-grad)" />
          <defs>
            <linearGradient id="mca-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F59E0B" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
          {/* Bell Base */}
          <path
            d="M24 14C19.5 14 17 18 17 23C17 26 15 28 14 29H34C33 28 31 26 31 23C31 18 28.5 14 24 14Z"
            fill="white"
          />
          <path d="M22 31C22 32.1 22.9 33 24 33C25.1 33 26 32.1 26 31H22Z" fill="white" />
          {/* Missed Call Phone Arrow Alert */}
          <circle cx="32" cy="16" r="4.5" fill="#EF4444" />
          <path
            d="M30 18L34 14M34 14H31M34 14V17"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    default:
      return (
        <div className={`rounded-xl bg-slate-100 flex items-center justify-center font-bold text-navy ${className}`}>
          IS
        </div>
      );
  }
}
