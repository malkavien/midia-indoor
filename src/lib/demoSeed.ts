import { AppDatabaseState } from '../types';
import { createAmbientTrackBlob, createJingleChimeBlob } from './demoAudio';
import { idbGetBlob, idbSaveBlob } from './idb';

function svgSlideDataUrl(
  bgFrom: string,
  bgTo: string,
  badge: string,
  title: string,
  subtitle: string,
  priceOrHighlight: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgFrom}"/>
        <stop offset="100%" stop-color="${bgTo}"/>
      </linearGradient>
      <radialGradient id="glow" cx="80%" cy="25%" r="55%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1920" height="1080" fill="url(#g)"/>
    <rect width="1920" height="1080" fill="url(#glow)"/>
    <circle cx="1650" cy="220" r="340" fill="#ffffff" fill-opacity="0.05"/>
    <circle cx="220" cy="920" r="280" fill="#ffffff" fill-opacity="0.04"/>
    <rect x="140" y="160" width="380" height="68" rx="34" fill="#ffffff" fill-opacity="0.18"/>
    <text x="330" y="205" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="700" fill="#ffffff" text-anchor="middle" letter-spacing="3">${badge}</text>
    <text x="140" y="420" font-family="system-ui, -apple-system, sans-serif" font-size="112" font-weight="800" fill="#ffffff">${title}</text>
    <text x="140" y="535" font-family="system-ui, -apple-system, sans-serif" font-size="46" font-weight="400" fill="#e4e4e7">${subtitle}</text>
    <rect x="140" y="650" width="640" height="170" rx="28" fill="#09090b" fill-opacity="0.38" stroke="#ffffff" stroke-opacity="0.25" stroke-width="3"/>
    <text x="460" y="758" font-family="system-ui, -apple-system, sans-serif" font-size="74" font-weight="800" fill="#fde047" text-anchor="middle">${priceOrHighlight}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export async function createInitialDemoState(): Promise<AppDatabaseState> {
  // Ensure demo audio blobs exist in IndexedDB so Radio + Vinheta playback works immediately
  const existingTrack1 = await idbGetBlob('demo-music-1');
  if (!existingTrack1) {
    await idbSaveBlob('demo-music-1', createAmbientTrackBlob([261.63, 329.63, 392.0], 14));
    await idbSaveBlob('demo-music-2', createAmbientTrackBlob([293.66, 369.99, 440.0], 14));
    await idbSaveBlob('demo-music-3', createAmbientTrackBlob([220.0, 277.18, 329.63], 14));
    await idbSaveBlob('demo-ad-1', createJingleChimeBlob(6));
    await idbSaveBlob('demo-ad-2', createJingleChimeBlob(5));
  }

  const now = new Date().toISOString();

  return {
    updatedAt: now,
    media: [
      {
        id: 'slide-1',
        title: 'Oferta Especial — Combo Café & Croissant',
        type: 'image',
        url: svgSlideDataUrl(
          '#312e81',
          '#0f172a',
          'OFERTA DO DIA',
          'Combo Café Gourmet',
          'Espresso duplo + Croissant amanteigado artesanal fresquinho',
          'Apenas R$ 16,90'
        ),
        durationSeconds: 8,
        createdAt: now
      },
      {
        id: 'slide-2',
        title: 'Aviso Institucional — Wi-Fi Clientes',
        type: 'image',
        url: svgSlideDataUrl(
          '#065f46',
          '#022c22',
          'CONECTE-SE GRÁTIS',
          'Wi-Fi Alta Velocidade',
          'Rede: Clientes_VIP  •  Escaneie o QR Code no balcão ou peça a senha',
          '100% Gratuito'
        ),
        durationSeconds: 8,
        createdAt: now
      },
      {
        id: 'slide-3',
        title: 'Promoção Relâmpago — Clube de Descontos',
        type: 'image',
        url: svgSlideDataUrl(
          '#7c2d12',
          '#450a0a',
          'CLUBE FIDELIDADE',
          'Cashback Instantâneo',
          'Cadastre seu CPF no caixa e ganhe descontos exclusivos toda semana',
          '15% OFF Hoje'
        ),
        durationSeconds: 8,
        createdAt: now
      },
      {
        id: 'music-1',
        title: 'Lounge Ambiente — Manhã Suave (Demo)',
        type: 'music',
        url: 'idb://demo-music-1',
        durationSeconds: 14,
        createdAt: now
      },
      {
        id: 'music-2',
        title: 'Chill Lo-Fi — Tarde Solar (Demo)',
        type: 'music',
        url: 'idb://demo-music-2',
        durationSeconds: 14,
        createdAt: now
      },
      {
        id: 'music-3',
        title: 'Acoustic Warm — Fim de Tarde (Demo)',
        type: 'music',
        url: 'idb://demo-music-3',
        durationSeconds: 14,
        createdAt: now
      },
      {
        id: 'ad-1',
        title: 'Vinheta — Chamada Ofertas do Dia (Demo)',
        type: 'ad',
        url: 'idb://demo-ad-1',
        durationSeconds: 6,
        createdAt: now
      },
      {
        id: 'ad-2',
        title: 'Anúncio — Clube de Benefícios 15% OFF (Demo)',
        type: 'ad',
        url: 'idb://demo-ad-2',
        durationSeconds: 5,
        createdAt: now
      }
    ],
    visualPlaylists: [
      {
        id: 'vpl-main',
        name: 'Programação Principal Loja',
        description: 'Destaques promocionais, avisos e ofertas rotativas',
        transition: 'fade',
        showClockOverlay: true,
        tickerText:
          'BEM-VINDO! Confira nossas ofertas especiais do dia • Cadastre-se no Clube Fidelidade e ganhe 15% de desconto na primeira compra • Horário de atendimento: Seg a Sáb das 08h às 21h.',
        items: [
          { id: 'vpli-1', mediaId: 'slide-1', durationSeconds: 8 },
          { id: 'vpli-2', mediaId: 'slide-2', durationSeconds: 8 },
          { id: 'vpli-3', mediaId: 'slide-3', durationSeconds: 8 }
        ]
      }
    ],
    radioPlaylists: [
      {
        id: 'rpl-main',
        name: 'Rádio Indoor + Vinhetas Comerciais',
        musicIds: ['music-1', 'music-2', 'music-3'],
        adIds: ['ad-1', 'ad-2'],
        adInsertionMode: 'every_x_tracks',
        adFrequencyValue: 2,
        shuffleMusic: false,
        musicVolume: 0.7,
        adVolume: 1.0,
        duckOnVideoAudio: true
      }
    ],
    screens: [
      {
        id: 'scr-1',
        name: 'TV Principal + Som Ambiente (Loja 01)',
        pairingCode: 'LOJA01',
        mode: 'both',
        visualPlaylistId: 'vpl-main',
        radioPlaylistId: 'rpl-main',
        orientation: 'landscape',
        lastSeenAt: now
      },
      {
        id: 'scr-2',
        name: 'Somente Rádio Ambiente (Recepção)',
        pairingCode: 'RADIO1',
        mode: 'radio_only',
        visualPlaylistId: null,
        radioPlaylistId: 'rpl-main',
        orientation: 'landscape',
        lastSeenAt: null
      }
    ]
  };
}
