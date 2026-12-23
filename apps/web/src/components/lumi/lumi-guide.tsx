"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/context/language-context";
import { Lumi, useLumiReducedMotion, type LumiPose } from "./lumi";

const welcomeBubbles = {
  en: ["Namaste!", "Be the light.", "Serve with compassion.", "Thank you, volunteer!", "Join Light today!"],
  hi: ["नमस्ते!", "रोशनी बनें।", "करुणा से सेवा करें।", "धन्यवाद, स्वयंसेवक!", "आज ही जुड़ें!"],
  or: ["ନମସ୍କାର!", "ଆଲୋକ ହୁଅନ୍ତୁ।", "ସହାନୁଭୂତିରେ ସେବା କରନ୍ତୁ।", "ଧନ୍ୟବାଦ!", "ଆଜି ଯୋଗ ଦିଅନ୍ତୁ!"],
};

function WelcomeLumi() {
  const { language } = useLanguage();
  const reducedMotion = useLumiReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => setIndex((previous) => (previous + 1) % welcomeBubbles[language].length), 2600);
    return () => window.clearInterval(timer);
  }, [language, reducedMotion]);
  return (
    <div className="flex w-28 shrink-0 flex-col items-center gap-1 sm:w-32">
      <span aria-hidden="true" className="rounded-lg border-2 border-sky-900 bg-white px-2 py-1 text-center text-xs font-bold text-sky-950">
        {welcomeBubbles[language][reducedMotion ? 0 : index]}
      </span>
      <Lumi pose="wave" className="w-20 sm:w-24" />
    </div>
  );
}

const messages = {
  home: ["Hi, I’m Lumi!", "Explore causes you care about and choose how you’d like to join.", "wave"],
  login: ["Hi, welcome back!", "Sign in to continue your work. Follow the steps on the form to get started.", "wave"],
  volunteer: ["Hi, future volunteer!", "Choose an organisation and complete your details to send your membership request.", "wave"],
  organisation: ["Hello, organisation team!", "Choose your organisation type to begin. You’ll be guided through the details and documents next.", "wave"],
  documents: ["A little tip from Lumi", "Have your organisation documents ready. Clear, readable files help the review team.", "share"],
  mentor: ["Hi, future mentor!", "Complete your details to begin guiding volunteers on their journey.", "lead"],
  volunteerSubmitted: ["Congratulations!", "Your volunteer request was submitted. Your organisation will review it next.", "cheer"],
  organisationSubmitted: ["Congratulations, team!", "Your organisation registration was submitted for review. We’re glad you’re here.", "cheer"],
  approved: ["Congratulations!", "Your volunteer application was approved. You can explore opportunities now.", "cheer"],
  volunteerDashboard: ["Hi, volunteer!", "Keep your profile up to date and explore drives that match your interests.", "wave"],
  organisationDashboard: ["Hello, team!", "Use your dashboard to host drives and review volunteer applications.", "lead"],
  opportunities: ["Let’s find your next opportunity", "Search by cause, role or location to find a drive that fits you.", "wave"],
  badges: ["Celebrate your progress!", "Verified service helps you earn points and progress through badge levels.", "cheer"],
  applicationSubmitted: ["Application submitted!", "The host organisation will review your application. You can follow its progress in My Applications.", "cheer"],
  applications: ["Follow your applications", "Check each status here for updates from host organisations.", "wave"],
  profile: ["Make your profile yours", "Add your skills and experience to help organisations get to know you.", "wave"],
  organisationProfile: ["Keep your details up to date", "Review your organisation information and verification documents here.", "lead"],
} as const satisfies Record<string, readonly [string, string, LumiPose]>;

export type LumiMessage = keyof typeof messages;

const greetings: Partial<Record<"hi" | "or", Partial<Record<LumiMessage, readonly [string, string]>>>> = {
  hi: {
    home: ["नमस्ते, मैं लूमी हूँ!", "अपनी पसंद के सामाजिक कार्य खोजें और जुड़ने का तरीका चुनें।"],
    login: ["फिर से स्वागत है!", "आगे बढ़ने के लिए लॉग इन करें और फ़ॉर्म के चरण पूरे करें।"],
    volunteer: ["नमस्ते, भावी स्वयंसेवक!", "संस्था चुनें और सदस्यता अनुरोध भेजने के लिए अपना विवरण भरें।"],
    organisation: ["नमस्ते, संस्था की टीम!", "शुरू करने के लिए अपनी संस्था का प्रकार चुनें।"],
    documents: ["लूमी की छोटी सलाह", "संस्था के साफ़ और पढ़ने योग्य दस्तावेज़ तैयार रखें।"],
    mentor: ["नमस्ते, भावी मार्गदर्शक!", "स्वयंसेवकों का मार्गदर्शन शुरू करने के लिए अपना विवरण भरें।"],
    volunteerSubmitted: ["बधाई हो!", "आपका अनुरोध भेज दिया गया है। अब संस्था इसकी समीक्षा करेगी।"],
    organisationSubmitted: ["टीम को बधाई!", "आपका पंजीकरण समीक्षा के लिए भेज दिया गया है।"],
    approved: ["बधाई हो!", "आपका आवेदन मंज़ूर हो गया है। अब अवसर खोजें।"],
    volunteerDashboard: ["नमस्ते, स्वयंसेवक!", "अपनी प्रोफ़ाइल अपडेट रखें और अपनी रुचि के अवसर खोजें।"],
    organisationDashboard: ["नमस्ते, टीम!", "यहाँ से अभियान चलाएँ और आवेदन देखें।"],
    opportunities: ["अपना अगला अवसर खोजें", "विषय, भूमिका या स्थान से खोजें।"],
    badges: ["अपनी प्रगति का उत्सव मनाएँ!", "सत्यापित सेवा से अंक और बैज अर्जित करें।"],
    applicationSubmitted: ["आवेदन भेज दिया गया!", "संस्था आपके आवेदन की समीक्षा करेगी। उसकी स्थिति अपने आवेदनों में देखें।"],
    applications: ["आवेदनों की स्थिति देखें", "यहाँ संस्थाओं से मिलने वाले अपडेट देखें।"],
    profile: ["अपनी प्रोफ़ाइल पूरी करें", "अपने कौशल और अनुभव जोड़ें।"],
    organisationProfile: ["विवरण अपडेट रखें", "अपनी संस्था की जानकारी और दस्तावेज़ यहाँ देखें।"],
  },
  or: {
    home: ["ନମସ୍କାର, ମୁଁ ଲୁମି!", "ଆପଣଙ୍କ ପସନ୍ଦର ସେବା ସୁଯୋଗ ଖୋଜନ୍ତୁ।"],
    login: ["ପୁଣି ସ୍ୱାଗତ!", "ଆଗକୁ ବଢ଼ିବା ପାଇଁ ଲଗ୍ ଇନ୍ କରନ୍ତୁ।"],
    volunteer: ["ନମସ୍କାର, ସ୍ୱେଚ୍ଛାସେବୀ!", "ସଂସ୍ଥା ବାଛି ନିଜ ବିବରଣୀ ପୂରଣ କରନ୍ତୁ।"],
    organisation: ["ନମସ୍କାର, ସଂସ୍ଥା ଟିମ୍!", "ଆରମ୍ଭ କରିବାକୁ ସଂସ୍ଥାର ପ୍ରକାର ବାଛନ୍ତୁ।"],
    documents: ["ଲୁମିର ପରାମର୍ଶ", "ସ୍ପଷ୍ଟ ଓ ପଢ଼ିବା ଯୋଗ୍ୟ ଦସ୍ତାବିଜ ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।"],
    mentor: ["ନମସ୍କାର, ମାର୍ଗଦର୍ଶକ!", "ନିଜ ବିବରଣୀ ପୂରଣ କରନ୍ତୁ।"],
    volunteerSubmitted: ["ଅଭିନନ୍ଦନ!", "ଆପଣଙ୍କ ଅନୁରୋଧ ସମୀକ୍ଷା ପାଇଁ ପଠାଯାଇଛି।"],
    organisationSubmitted: ["ଟିମ୍‌କୁ ଅଭିନନ୍ଦନ!", "ପଞ୍ଜୀକରଣ ସମୀକ୍ଷା ପାଇଁ ପଠାଯାଇଛି।"],
    approved: ["ଅଭିନନ୍ଦନ!", "ଆପଣଙ୍କ ଆବେଦନ ଅନୁମୋଦିତ ହୋଇଛି।"],
    volunteerDashboard: ["ନମସ୍କାର!", "ପ୍ରୋଫାଇଲ ଅଦ୍ୟତନ କରନ୍ତୁ ଏବଂ ସୁଯୋଗ ଖୋଜନ୍ତୁ।"],
    organisationDashboard: ["ନମସ୍କାର, ଟିମ୍!", "ଏଠାରେ କାର୍ଯ୍ୟକ୍ରମ ଓ ଆବେଦନ ପରିଚାଳନା କରନ୍ତୁ।"],
    opportunities: ["ପରବର୍ତ୍ତୀ ସୁଯୋଗ ଖୋଜନ୍ତୁ", "ବିଷୟ କିମ୍ବା ସ୍ଥାନ ଦ୍ୱାରା ଖୋଜନ୍ତୁ।"],
    badges: ["ପ୍ରଗତି ପାଳନ କରନ୍ତୁ!", "ଯାଞ୍ଚିତ ସେବା ଦ୍ୱାରା ବ୍ୟାଜ୍ ଅର୍ଜନ କରନ୍ତୁ।"],
    applicationSubmitted: ["ଆବେଦନ ପଠାଗଲା!", "ସଂସ୍ଥା ଆପଣଙ୍କ ଆବେଦନ ସମୀକ୍ଷା କରିବ।"],
    applications: ["ଆବେଦନର ସ୍ଥିତି ଦେଖନ୍ତୁ", "ଏଠାରେ ସଂସ୍ଥାର ଅପଡେଟ୍ ଦେଖନ୍ତୁ।"],
    profile: ["ନିଜ ପ୍ରୋଫାଇଲ ପୂରଣ କରନ୍ତୁ", "ନିଜ ଦକ୍ଷତା ଓ ଅନୁଭବ ଯୋଡନ୍ତୁ।"],
    organisationProfile: ["ବିବରଣୀ ଅଦ୍ୟତନ କରନ୍ତୁ", "ସଂସ୍ଥାର ତଥ୍ୟ ଓ ଦସ୍ତାବିଜ ଦେଖନ୍ତୁ।"],
  },
};

export function LumiGuide({ message }: { message: LumiMessage }) {
  const { language } = useLanguage();
  const [englishTitle, englishText, pose] = messages[message];
  const translated = language === "en" ? undefined : greetings[language]?.[message];
  return (
    <aside aria-label="Lumi" className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-3 text-sky-950 sm:gap-4 sm:p-4">
      {message === "home" ? <WelcomeLumi /> : <Lumi pose={pose} className="w-16 sm:w-20" />}
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wide text-sky-700">Lumi</p>
        <p className="font-bold leading-snug">{translated?.[0] ?? englishTitle}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-700">{translated?.[1] ?? englishText}</p>
      </div>
    </aside>
  );
}
