import type { LanguageCode, LanguageOption } from '../types/suraksha';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    bcp47: 'en-IN',
    greeting: 'I am your assistant. How may I help you today?',
    quickPrompts: [
      'There is heavy waterlogging near my street. What should I do?',
      'Is air quality safe for morning walks today?',
      'How do I prepare for a heatwave at home?',
      'Which emergency numbers should I keep ready?',
    ],
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    bcp47: 'hi-IN',
    greeting: 'मैं आपका सहायक हूँ। आज मैं आपकी कैसे मदद कर सकता हूँ?',
    quickPrompts: [
      'मेरे इलाके में पानी भर गया है, मुझे क्या करना चाहिए?',
      'आज बाहर निकलते समय हवा कैसी है और क्या मास्क लगाऊँ?',
      'लू (हीटवेव) से बचने के आसान उपाय बताइए।',
    ],
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    bcp47: 'mr-IN',
    greeting: 'मी तुमचा सहाय्यक आहे. आज मी तुम्हाला कशी मदत करू शकतो?',
    quickPrompts: [
      'माझ्या भागात खूप पाणी साचले आहे. मी काय करू?',
      'आज हवेची गुणवत्ता कशी आहे? मास्क वापरणे गरजेचे आहे का?',
      'उष्णतेच्या लाटेपासून सुरक्षित राहण्यासाठी सोप्या सूचना द्या.',
    ],
  },
  {
    code: 'gu',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    bcp47: 'gu-IN',
    greeting: 'હું તમારો સહાયક છું. આજે હું તમને કેવી રીતે મદદ કરી શકું?',
    quickPrompts: [
      'મારા વિસ્તારમાં પાણી ભરાયું છે, મારે શું કરવું?',
      'ગરમીના મોજાથી બચવાના સરળ ઉપાયો જણાવો.',
      'હવાની ગુણવત્તા ખરાબ હોય ત્યારે શું કાળજી રાખવી?',
    ],
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    bcp47: 'bn-IN',
    greeting: 'আমি আপনার সহায়ক। আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?',
    quickPrompts: [
      'আমার এলাকায় জল জমে গেছে, এখন কী করব?',
      'তীব্র গরমে নিরাপদ থাকার সহজ উপায় বলুন।',
      'বায়ু দূষণ বেশি থাকলে কী সতর্কতা নেব?',
    ],
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    bcp47: 'ta-IN',
    greeting: 'நான் உங்கள் உதவியாளர். இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?',
    quickPrompts: [
      'என் பகுதியில் தண்ணீர் தேங்கியுள்ளது. நான் என்ன செய்ய வேண்டும்?',
      'வெப்ப அலையிலிருந்து பாதுகாப்பாக இருக்க எளிய வழிகள் கூறுங்கள்.',
      'காற்று மாசு அதிகமாக இருக்கும்போது என்ன செய்ய வேண்டும்?',
    ],
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    bcp47: 'te-IN',
    greeting: 'నేను మీ సహాయకుడిని. ఈరోజు నేను మీకు ఎలా సహాయం చేయగలను?',
    quickPrompts: [
      'మా ప్రాంతంలో నీరు నిలిచిపోయింది, నేను ఏమి చేయాలి?',
      'వేడిగాలుల నుండి రక్షించుకునే సులభమైన జాగ్రత్తలు చెప్పండి.',
      'గాలి నాణ్యత తక్కువగా ఉంటే ఏం చేయాలి?',
    ],
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    bcp47: 'kn-IN',
    greeting: 'ನಾನು ನಿಮ್ಮ ಸಹಾಯಕ. ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?',
    quickPrompts: [
      'ನನ್ನ ಪ್ರದೇಶದಲ್ಲಿ ನೀರು ನಿಂತಿದೆ, ನಾನು ಏನು ಮಾಡಬೇಕು?',
      'ಬಿಸಿಗಾಳಿಯಿಂದ ಸುರಕ್ಷಿತವಾಗಿರಲು ಸರಳ ಸಲಹೆ ನೀಡಿ.',
      'ಗಾಳಿಯ ಗುಣಮಟ್ಟ ಕಡಿಮೆಯಾದಾಗ ಯಾವ ಮುನ್ನೆಚ್ಚರಿಕೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕು?',
    ],
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    bcp47: 'ml-IN',
    greeting: 'ഞാൻ നിങ്ങളുടെ സഹായിയാണ്. ഇന്ന് എനിക്ക് നിങ്ങളെ എങ്ങനെ സഹായിക്കാം?',
    quickPrompts: [
      'എന്റെ പ്രദേശത്ത് വെള്ളം കയറിയിട്ടുണ്ട്, ഞാൻ എന്ത് ചെയ്യണം?',
      'കടുത്ത ചൂടിൽ നിന്ന് രക്ഷപ്പെടാൻ ലളിതമായ നിർദ്ദേശങ്ങൾ നൽകുക.',
      'വായു മലിനീകരണം കൂടുതലാകുമ്പോൾ എന്താണ് ശ്രദ്ധിക്കേണ്ടത്?',
    ],
  },
  {
    code: 'pa',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    bcp47: 'pa-IN',
    greeting: 'ਮੈਂ ਤੁਹਾਡਾ ਸਹਾਇਕ ਹਾਂ। ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?',
    quickPrompts: [
      'ਮੇਰੇ ਇਲਾਕੇ ਵਿੱਚ ਪਾਣੀ ਭਰ ਗਿਆ ਹੈ, ਮੈਨੂੰ ਕੀ ਕਰਨਾ ਚਾਹੀਦਾ ਹੈ?',
      'ਗਰਮੀ ਦੀ ਲਹਿਰ ਤੋਂ ਬਚਣ ਦੇ ਆਸਾਨ ਤਰੀਕੇ ਦੱਸੋ।',
      'ਹਵਾ ਖਰਾਬ ਹੋਣ ਤੇ ਕਿਹੜੀਆਂ ਸਾਵਧਾਨੀਆਂ ਰੱਖੀਆਂ ਜਾਣ?',
    ],
  },
];

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

export function pickBestVoiceForLanguage(bcp47: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const exact = voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase());
  if (exact) return exact;

  const prefix = bcp47.split('-')[0].toLowerCase();
  const family = voices.find((v) => v.lang.toLowerCase().startsWith(`${prefix}-`) || v.lang.toLowerCase() === prefix);
  if (family) return family;

  const fallbackEnIn = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  return fallbackEnIn || voices[0] || null;
}

export function speakText(
  text: string,
  languageCode: LanguageCode,
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: () => void }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onError?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/[*#_`]/g, '').replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      callbacks?.onEnd?.();
      return false;
    }

    const opt = getLanguageOption(languageCode);
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = opt.bcp47;
    utterance.rate = 0.94; // Slightly calmer, easier pace for elderly listeners
    utterance.pitch = 1.0;

    const voice = pickBestVoiceForLanguage(opt.bcp47);
    if (voice) utterance.voice = voice;

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
