
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";

export type Language = "en" | "hi" | "or";

const translations = {
  en: {
    home: "Home",
    opportunities: "Opportunities",
    mentors: "Mentors",
    about: "About",
    blog: "Blog",
    contact: "Contact",
    login: "Log in",
    joinLight: "Join Light",
    joinVolunteer: "Join as Volunteer",
    registerOrganisation: "Register Organisation",
    joinMentor: "Join as Mentor",
    findCauses: "Find causes & build verified hours",
    guideVolunteers: "Guide volunteers in community impact",
    myDashboard: "My Dashboard",
    signOut: "Sign out",
    signedInAs: "Signed in as:",
    language: "Language",
    coordinate: "Post drives & coordinate volunteers",
    cities: "Volunteer by city",
    homeHeadline: "Be the Light in Someone’s World.",
    homeTagline: "Volunteer for Causes That Matter.",
    homeSummary: "Discover verified volunteer opportunities, internships, and skill-based mentorships with registered social impact organisations.",
    startVolunteering: "Start Volunteering",
    verifiedHours: "Verified volunteer hours",
    verifiedVolunteers: "Volunteers with verified hours",
    completedDrives: "Drives with verified participation",
  },
  hi: {
    home: "होम",
    opportunities: "अवसर",
    mentors: "मार्गदर्शक",
    about: "हमारे बारे में",
    blog: "ब्लॉग",
    contact: "संपर्क करें",
    login: "लॉग इन",
    joinLight: "लाइट से जुड़ें",
    joinVolunteer: "स्वयंसेवक के रूप में जुड़ें",
    registerOrganisation: "संस्था पंजीकृत करें",
    joinMentor: "मार्गदर्शक के रूप में जुड़ें",
    findCauses: "अवसर खोजें और सत्यापित घंटे अर्जित करें",
    guideVolunteers: "सामुदायिक कार्यों में स्वयंसेवकों का मार्गदर्शन करें",
    myDashboard: "मेरा डैशबोर्ड",
    signOut: "लॉग आउट",
    signedInAs: "लॉग इन हैं:",
    language: "भाषा",
    coordinate: "अवसर प्रकाशित करें और स्वयंसेवकों का समन्वय करें",
    cities: "शहर के अनुसार स्वयंसेवा",
    homeHeadline: "किसी के जीवन में रोशनी बनें।",
    homeTagline: "ज़रूरी कार्यों के लिए स्वयंसेवा करें।",
    homeSummary: "पंजीकृत सामाजिक संस्थाओं के साथ सत्यापित स्वयंसेवा, इंटर्नशिप और कौशल-आधारित मार्गदर्शन के अवसर खोजें।",
    startVolunteering: "स्वयंसेवा शुरू करें",
    verifiedHours: "सत्यापित स्वयंसेवा घंटे",
    verifiedVolunteers: "सत्यापित घंटों वाले स्वयंसेवक",
    completedDrives: "सत्यापित भागीदारी वाले अभियान",
  },
  or: {
    home: "ମୂଳପୃଷ୍ଠା",
    opportunities: "ସୁଯୋଗ",
    mentors: "ମାର୍ଗଦର୍ଶକ",
    about: "ଆମ ବିଷୟରେ",
    blog: "ବ୍ଲଗ୍",
    contact: "ଯୋଗାଯୋଗ",
    login: "ଲଗ୍ ଇନ୍",
    joinLight: "ଲାଇଟ୍‌ରେ ଯୋଗ ଦିଅନ୍ତୁ",
    joinVolunteer: "ସ୍ୱେଚ୍ଛାସେବକ ଭାବେ ଯୋଗ ଦିଅନ୍ତୁ",
    registerOrganisation: "ସଂସ୍ଥା ପଞ୍ଜୀକରଣ କରନ୍ତୁ",
    joinMentor: "ମାର୍ଗଦର୍ଶକ ଭାବେ ଯୋଗ ଦିଅନ୍ତୁ",
    findCauses: "ସେବା ସୁଯୋଗ ଖୋଜନ୍ତୁ ଏବଂ ଯାଞ୍ଚିତ ସେବା ଘଣ୍ଟା ଅର୍ଜନ କରନ୍ତୁ",
    guideVolunteers: "ସାମୂହିକ ସେବାରେ ସ୍ୱେଚ୍ଛାସେବକଙ୍କୁ ମାର୍ଗଦର୍ଶନ କରନ୍ତୁ",
    myDashboard: "ମୋ ଡ୍ୟାସବୋର୍ଡ",
    signOut: "ଲଗ୍ ଆଉଟ୍",
    signedInAs: "ଲଗ୍ ଇନ୍ କରିଛନ୍ତି:",
    language: "ଭାଷା",
    coordinate: "ସେବା ସୁଯୋଗ ପ୍ରକାଶ କରନ୍ତୁ ଏବଂ ସ୍ୱେଚ୍ଛାସେବକଙ୍କ ସହ ସମନ୍ୱୟ କରନ୍ତୁ",
    cities: "ସହର ଅନୁସାରେ ସ୍ୱେଚ୍ଛାସେବା",
    homeHeadline: "କାହାରି ଜୀବନରେ ଆଲୋକ ଆଣନ୍ତୁ।",
    homeTagline: "ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ କାର୍ଯ୍ୟ ପାଇଁ ସ୍ୱେଚ୍ଛାସେବା କରନ୍ତୁ।",
    homeSummary: "ପଞ୍ଜୀକୃତ ସାମାଜିକ ସଂସ୍ଥା ସହିତ ଯାଞ୍ଚିତ ସ୍ୱେଚ୍ଛାସେବା, ପ୍ରଶିକ୍ଷଣ ଓ ଦକ୍ଷତାଭିତ୍ତିକ ମାର୍ଗଦର୍ଶନ ସୁଯୋଗ ଖୋଜନ୍ତୁ।",
    startVolunteering: "ସ୍ୱେଚ୍ଛାସେବା ଆରମ୍ଭ କରନ୍ତୁ",
    verifiedHours: "ଯାଞ୍ଚିତ ସ୍ୱେଚ୍ଛାସେବା ଘଣ୍ଟା",
    verifiedVolunteers: "ଯାଞ୍ଚିତ ସେବା ଘଣ୍ଟା ଥିବା ସ୍ୱେଚ୍ଛାସେବକ",
    completedDrives: "ଯାଞ୍ଚିତ ଅଂଶଗ୍ରହଣ ଥିବା ଅଭିଯାନ",
  },
};

type TranslationKey = keyof typeof translations.en;

type LanguageContextType = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

const STORAGE_KEY = "site-language";

const listeners = new Set<() => void>();

function getLanguageSnapshot(): Language {
  if (typeof window === "undefined") {
    return "en";
  }

  const savedLanguage = localStorage.getItem(STORAGE_KEY);

  return savedLanguage === "hi" || savedLanguage === "or" ? savedLanguage : "en";
}

function getServerLanguageSnapshot(): Language {
  return "en";
}

function subscribeToLanguage(callback: () => void) {
  listeners.add(callback);

  function handleStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      callback();
    }
  }

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function updateLanguage(nextLanguage: Language) {
  localStorage.setItem(STORAGE_KEY, nextLanguage);

  listeners.forEach((callback) => callback());
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function setLanguage(nextLanguage: Language) {
    updateLanguage(nextLanguage);
  }

  function t(key: TranslationKey) {
    return translations[language][key];
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }

  return context;
}
