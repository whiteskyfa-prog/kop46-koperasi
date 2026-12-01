// Utilitas Suara Notifikasi Transaksi Ceria (Web Speech API - Google Bahasa Indonesia)

const SATUAN = [
  '',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'delapan',
  'sembilan',
  'sepuluh',
  'sebelas',
];

function terbilangCore(n: number): string {
  if (n <= 0) return '';
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${terbilangCore(n - 10)} belas`;
  if (n < 100) {
    const puluhan = Math.floor(n / 10);
    const sisa = n % 10;
    return `${terbilangCore(puluhan)} puluh${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 200) {
    const sisa = n % 100;
    return `seratus${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1000) {
    const ratusan = Math.floor(n / 100);
    const sisa = n % 100;
    return `${terbilangCore(ratusan)} ratus${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 2000) {
    const sisa = n % 1000;
    return `seribu${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000) {
    const ribuan = Math.floor(n / 1000);
    const sisa = n % 1000;
    return `${terbilangCore(ribuan)} ribu${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const jutaan = Math.floor(n / 1_000_000);
    const sisa = n % 1_000_000;
    return `${terbilangCore(jutaan)} juta${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000_000_000) {
    const miliaran = Math.floor(n / 1_000_000_000);
    const sisa = n % 1_000_000_000;
    return `${terbilangCore(miliaran)} miliar${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  const triliunan = Math.floor(n / 1_000_000_000_000);
  const sisa = n % 1_000_000_000_000;
  return `${terbilangCore(triliunan)} triliun${sisa > 0 ? ` ${terbilangCore(sisa)}` : ''}`;
}

export function numberToIndonesianWords(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? Math.max(0, amount) : 0);
  if (rounded === 0) return 'nol';
  return terbilangCore(rounded).replace(/\s+/g, ' ').trim();
}

export function formatQrisVoiceAnnouncement(amount: number): string {
  const words = numberToIndonesianWords(amount);
  return `Yeay! Pembayaran QRIS sebesar ${words} rupiah berhasil masuk ke Kop46! Terima kasih ya!`;
}

export function formatCashSaleVoiceAnnouncement(totalAmount: number, changeAmount: number): string {
  const totalWords = numberToIndonesianWords(totalAmount);
  const safeChange = Math.round(Number.isFinite(changeAmount) ? Math.max(0, changeAmount) : 0);
  if (safeChange === 0) {
    return `Yeay! Transaksi tunai sebesar ${totalWords} rupiah berhasil! Uangnya pas ya, terima kasih!`;
  }
  const changeWords = numberToIndonesianWords(safeChange);
  return `Yeay! Transaksi tunai sebesar ${totalWords} rupiah berhasil! Kembaliannya ${changeWords} rupiah. Terima kasih ya!`;
}

export function formatBuyerOrderVoiceAnnouncement(totalAmount: number): string {
  const totalWords = numberToIndonesianWords(totalAmount);
  return `Yeay! Pesananmu di Kop46 sebesar ${totalWords} rupiah berhasil dibuat! Simpan struk digital dan QR Pass-nya untuk pengambilan ya!`;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let listenerRegistered = false;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    const list = window.speechSynthesis.getVoices();
    if (Array.isArray(list) && list.length > 0) {
      cachedVoices = list;
    }
    if (!listenerRegistered && typeof window.speechSynthesis.addEventListener === 'function') {
      listenerRegistered = true;
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        try {
          const updated = window.speechSynthesis.getVoices();
          if (Array.isArray(updated) && updated.length > 0) {
            cachedVoices = updated;
          }
        } catch {
          // Abaikan error load suara
        }
      });
    }
  } catch {
    // Abaikan error browser
  }
  return cachedVoices;
}

// Pre-warm daftar suara browser saat modul dimuat
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
}

export function pickIndonesianCheerfulVoice(): SpeechSynthesisVoice | null {
  const voices = refreshVoices();
  if (!voices.length) return null;

  const isIndoLang = (v: SpeechSynthesisVoice) =>
    /^id([_-]|$)/i.test(v.lang || '') || (v.name || '').toLowerCase().includes('indonesia');

  const indonesianVoices = voices.filter(isIndoLang);
  if (indonesianVoices.length > 0) {
    // 1. Prioritaskan Google Bahasa Indonesia
    const googleIndo = indonesianVoices.find((v) =>
      (v.name || '').toLowerCase().includes('google')
    );
    if (googleIndo) return googleIndo;

    // 2. Prioritaskan suara wanita Indonesia jika tersedia
    const femaleKeywords = ['female', 'wanita', 'perempuan', 'gadis', 'damayanti', 'arin', 'siti', 'putri', 'natural'];
    const femaleIndo = indonesianVoices.find((v) => {
      const name = (v.name || '').toLowerCase();
      return femaleKeywords.some((kw) => name.includes(kw));
    });
    if (femaleIndo) return femaleIndo;

    // 3. Fallback ke suara Bahasa Indonesia pertama yang tersedia
    return indonesianVoices[0];
  }

  // 4. Fallback ke default voice browser jika suara id-ID belum dimuat / tidak tersedia
  const defaultVoice = voices.find((v) => v.default) || voices[0] || null;
  return defaultVoice;
}

export function stopQrisVoice(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Abaikan
  }
}

export function speakCheerfulText(text: string, isMuted = false): boolean {
  if (isMuted || !text) return false;
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.pitch = 1.25;
    utterance.rate = 1.05;
    utterance.volume = 1;
    utterance.onerror = () => {
      // Abaikan error speech synthesis jika browser memblokir autoplay atau voice belum siap
    };

    const chosenVoice = pickIndonesianCheerfulVoice();
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    const performSpeak = () => {
      try {
        synth.speak(utterance);
        if (synth.paused) {
          synth.resume();
        }
      } catch {
        // Abaikan error browser
      }
    };

    if (synth.speaking || synth.pending) {
      synth.cancel();
      window.setTimeout(performSpeak, 15);
    } else {
      performSpeak();
    }
    return true;
  } catch {
    return false;
  }
}

export function speakQrisPaymentSuccess(amount: number, isMuted = false): boolean {
  return speakCheerfulText(formatQrisVoiceAnnouncement(amount), isMuted);
}

export function speakCashSaleSuccess(
  totalAmount: number,
  changeAmount: number,
  isMuted = false
): boolean {
  return speakCheerfulText(formatCashSaleVoiceAnnouncement(totalAmount, changeAmount), isMuted);
}

export function speakBuyerOrderSuccess(totalAmount: number, isMuted = false): boolean {
  return speakCheerfulText(formatBuyerOrderVoiceAnnouncement(totalAmount), isMuted);
}
