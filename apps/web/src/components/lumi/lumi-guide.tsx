"use client";

import { createContext, Suspense, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import { Lumi, type LumiPose } from "./lumi";

function subscribeToCompactScreen(callback: () => void) {
  const query = window.matchMedia("(max-width: 639px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function getCompactScreen() {
  return window.matchMedia("(max-width: 639px)").matches;
}
function getServerCompactScreen() {
  return true;
}

const messages = {
  home: ["Hi, I’m Lumi!", "Explore causes you care about and choose how you’d like to join.", "wave"],
  login: ["Hi, welcome back!", "Sign in to continue your work. Follow the steps on the form to get started.", "wave"],
  volunteer: ["Hi, future volunteer!", "Choose an organisation and complete your details to send your membership request.", "wave"],
  organisation: ["Hello, organisation team!", "Choose your organisation type to begin. You’ll be guided through the details and documents next.", "wave"],
  organisationDetails: ["Let’s add your organisation details", "Enter your organisation’s name, contact person and official contact information. Check that the details match your records.", "wave"],
  documents: ["Time for your documents", "Upload the documents requested for your organisation type. Make sure each file is clear and readable.", "share"],
  organisationOtp: ["Verify your official email", "Send the code to your organisation’s email address, then enter it here to continue.", "wave"],
  organisationOtpSent: ["Check your organisation email", "Enter the 6-digit code sent to your official email. You can request another code if needed.", "wave"],
  organisationConsent: ["One last review, team!", "Review your registration and the terms before giving consent and submitting it for review.", "lead"],
  mentor: ["Hi, future mentor!", "Complete your details to begin guiding volunteers on their journey.", "lead"],
  volunteerDetails: ["Let’s complete your profile", "Add your personal details and review the form before submitting your volunteer request.", "wave"],
  registrationOtp: ["Verify your email", "Send a code to your email address to continue registration.", "wave"],
  registrationOtpSent: ["Check your email", "Enter the code sent to your email. You can request another code if needed.", "wave"],
  registrationVerified: ["Email verified!", "Finish reviewing your details and submit your registration when you’re ready.", "cheer"],
  loginOtp: ["Check your email to continue", "Enter the login code sent to your registered email address.", "wave"],
  volunteerSubmitted: ["Congratulations!", "Your volunteer request was submitted. Your organisation will review it next.", "cheer"],
  organisationSubmitted: ["Congratulations, team!", "Your organisation registration was submitted for review. We’re glad you’re here.", "cheer"],
  approved: ["Congratulations!", "Your volunteer application was approved. You can explore opportunities now.", "cheer"],
  volunteerDashboard: ["Hi, volunteer!", "Keep your profile up to date and explore drives that match your interests.", "wave"],
  organisationDashboard: ["Hello, team!", "Use your dashboard to host drives and review volunteer applications.", "lead"],
  driveScope: ["Plan your drive", "Start with a title and category that describe the cause and the role.", "lead"],
  driveLogistics: ["Set the logistics", "Add the date, location or remote mode, and the number of volunteer openings.", "wave"],
  driveDescription: ["Describe the opportunity", "Explain the work volunteers will do, then review your details before submitting.", "share"],
  applicantReview: ["Review your applicants", "Open each application to read the volunteer’s details and record your decision.", "wave"],
  inviteVolunteers: ["Invite past volunteers", "Browse eligible volunteers and choose who you’d like to invite to this drive.", "wave"],
  profileEditing: ["Editing your profile?", "Update your skills and experience, then save your changes.", "wave"],
  profileIncomplete: ["Build your profile", "Complete the remaining profile fields to help organisations understand your experience.", "wave"],
  profileSaved: ["Profile saved!", "Your latest profile details have been saved.", "cheer"],
  applicationsActive: ["Active applications", "Follow applications that are still being reviewed or worked on.", "wave"],
  applicationsSelected: ["Selected applications", "Check the details of drives where you’ve been selected.", "cheer"],
  applicationsCompleted: ["Completed applications", "Review your finished drives and any recorded service details.", "cheer"],
  applicationsClosed: ["Closed applications", "Check closed applications here, or explore opportunities for your next drive.", "wave"],
  badgesEarned: ["Your earned badges", "These badges recognise your verified contributions.", "cheer"],
  badgesUnearned: ["Your next badges", "See which achievements are still ahead as you complete verified service.", "wave"],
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
    organisationDetails: ["संस्था का विवरण भरें", "संस्था का नाम, संपर्क व्यक्ति और आधिकारिक संपर्क जानकारी दर्ज करें।"],
    documents: ["अब दस्तावेज़ अपलोड करें", "अपनी संस्था के प्रकार के अनुसार साफ़ और पढ़ने योग्य दस्तावेज़ अपलोड करें।"],
    organisationOtp: ["आधिकारिक ईमेल सत्यापित करें", "संस्था के ईमेल पर कोड भेजें और आगे बढ़ने के लिए यहाँ दर्ज करें।"],
    organisationOtpSent: ["संस्था का ईमेल देखें", "ईमेल पर भेजा गया 6 अंकों का कोड दर्ज करें। ज़रूरत हो तो नया कोड मँगाएँ।"],
    organisationConsent: ["अंतिम समीक्षा करें!", "सहमति देने और पंजीकरण भेजने से पहले विवरण और शर्तें पढ़ें।"],
    volunteerDetails: ["अपना विवरण पूरा करें", "अपनी जानकारी भरें और आवेदन भेजने से पहले जाँच लें।"],
    registrationOtp: ["ईमेल सत्यापित करें", "पंजीकरण जारी रखने के लिए अपने ईमेल पर कोड भेजें।"],
    registrationOtpSent: ["अपना ईमेल देखें", "ईमेल पर भेजा गया कोड दर्ज करें। ज़रूरत हो तो नया कोड मँगाएँ।"],
    registrationVerified: ["ईमेल सत्यापित हो गया!", "अपना विवरण जाँचकर पंजीकरण भेजें।"],
    loginOtp: ["आगे बढ़ने के लिए ईमेल देखें", "अपने पंजीकृत ईमेल पर भेजा गया लॉगिन कोड दर्ज करें।"],
    mentor: ["नमस्ते, भावी मार्गदर्शक!", "स्वयंसेवकों का मार्गदर्शन शुरू करने के लिए अपना विवरण भरें।"],
    volunteerSubmitted: ["बधाई हो!", "आपका अनुरोध भेज दिया गया है। अब संस्था इसकी समीक्षा करेगी।"],
    organisationSubmitted: ["टीम को बधाई!", "आपका पंजीकरण समीक्षा के लिए भेज दिया गया है।"],
    approved: ["बधाई हो!", "आपका आवेदन मंज़ूर हो गया है। अब अवसर खोजें।"],
    volunteerDashboard: ["नमस्ते, स्वयंसेवक!", "अपनी प्रोफ़ाइल अपडेट रखें और अपनी रुचि के अवसर खोजें।"],
    organisationDashboard: ["नमस्ते, टीम!", "यहाँ से अभियान चलाएँ और आवेदन देखें।"],
    driveScope: ["अभियान की योजना बनाएँ", "कार्य के लिए स्पष्ट शीर्षक और श्रेणी चुनें।"],
    driveLogistics: ["आयोजन का विवरण भरें", "तारीख, स्थान या ऑनलाइन विकल्प और स्वयंसेवकों की संख्या बताएँ।"],
    driveDescription: ["अवसर का वर्णन करें", "काम का विवरण लिखें और भेजने से पहले जानकारी जाँचें।"],
    applicantReview: ["आवेदनों की समीक्षा करें", "स्वयंसेवकों का विवरण पढ़ें और अपना निर्णय दर्ज करें।"],
    inviteVolunteers: ["स्वयंसेवकों को आमंत्रित करें", "योग्य स्वयंसेवकों में से चुनकर उन्हें आमंत्रित करें।"],
    profileEditing: ["प्रोफ़ाइल संपादित करें", "अपने कौशल और अनुभव अपडेट करके बदलाव सहेजें।"],
    profileIncomplete: ["प्रोफ़ाइल पूरी करें", "बचे हुए विवरण भरें ताकि संस्थाएँ आपका अनुभव जान सकें।"],
    profileSaved: ["प्रोफ़ाइल सहेज ली गई!", "आपकी नई जानकारी सहेज ली गई है।"],
    applicationsActive: ["सक्रिय आवेदन", "समीक्षा में चल रहे आवेदनों की स्थिति देखें।"],
    applicationsSelected: ["चयनित आवेदन", "जिन अभियानों में आपका चयन हुआ है, उनका विवरण देखें।"],
    applicationsCompleted: ["पूरे हुए आवेदन", "पूरे हुए अभियानों और सेवा विवरण की समीक्षा करें।"],
    applicationsClosed: ["बंद आवेदन", "बंद आवेदनों की स्थिति देखें या नए अवसर खोजें।"],
    badgesEarned: ["अर्जित बैज", "ये बैज आपकी सत्यापित सेवाओं को दर्शाते हैं।"],
    badgesUnearned: ["अगले बैज", "देखें कि आगे कौन से बैज अर्जित कर सकते हैं।"],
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
    organisationDetails: ["ସଂସ୍ଥାର ବିବରଣୀ ଦିଅନ୍ତୁ", "ସଂସ୍ଥାର ନାମ, ଯୋଗାଯୋଗ ବ୍ୟକ୍ତି ଓ ଅଧିକୃତ ତଥ୍ୟ ଦିଅନ୍ତୁ।"],
    documents: ["ଏବେ ଦସ୍ତାବିଜ ଅପଲୋଡ୍ କରନ୍ତୁ", "ସଂସ୍ଥା ପାଇଁ ଆବଶ୍ୟକ ସ୍ପଷ୍ଟ ଦସ୍ତାବିଜ ଅପଲୋଡ୍ କରନ୍ତୁ।"],
    organisationOtp: ["ଅଧିକୃତ ଇମେଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ", "ସଂସ୍ଥାର ଇମେଲ୍‌କୁ କୋଡ୍ ପଠାଇ ଏଠାରେ ଦିଅନ୍ତୁ।"],
    organisationOtpSent: ["ସଂସ୍ଥାର ଇମେଲ୍ ଦେଖନ୍ତୁ", "ପଠାଯାଇଥିବା ୬ ଅଙ୍କର କୋଡ୍ ଦିଅନ୍ତୁ। ଆବଶ୍ୟକ ହେଲେ ନୂଆ କୋଡ୍ ମାଗନ୍ତୁ।"],
    organisationConsent: ["ଶେଷ ଯାଞ୍ଚ କରନ୍ତୁ!", "ସମ୍ମତି ଦେବା ଓ ପଞ୍ଜୀକରଣ ପଠାଇବା ପୂର୍ବରୁ ତଥ୍ୟ ଏବଂ ସର୍ତ୍ତ ପଢ଼ନ୍ତୁ।"],
    volunteerDetails: ["ନିଜ ବିବରଣୀ ପୂରଣ କରନ୍ତୁ", "ଆବେଦନ ପଠାଇବା ପୂର୍ବରୁ ନିଜ ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ।"],
    registrationOtp: ["ଇମେଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ", "ପଞ୍ଜୀକରଣ ପାଇଁ ଇମେଲ୍‌କୁ କୋଡ୍ ପଠାନ୍ତୁ।"],
    registrationOtpSent: ["ନିଜ ଇମେଲ୍ ଦେଖନ୍ତୁ", "ପଠାଯାଇଥିବା କୋଡ୍ ଦିଅନ୍ତୁ। ଆବଶ୍ୟକ ହେଲେ ନୂଆ କୋଡ୍ ମାଗନ୍ତୁ।"],
    registrationVerified: ["ଇମେଲ୍ ଯାଞ୍ଚ ହେଲା!", "ନିଜ ବିବରଣୀ ଯାଞ୍ଚ କରି ପଞ୍ଜୀକରଣ ପଠାନ୍ତୁ।"],
    loginOtp: ["ଆଗକୁ ବଢ଼ିବାକୁ ଇମେଲ୍ ଦେଖନ୍ତୁ", "ଇମେଲ୍‌କୁ ପଠାଯାଇଥିବା ଲଗ୍ ଇନ୍ କୋଡ୍ ଦିଅନ୍ତୁ।"],
    mentor: ["ନମସ୍କାର, ମାର୍ଗଦର୍ଶକ!", "ନିଜ ବିବରଣୀ ପୂରଣ କରନ୍ତୁ।"],
    volunteerSubmitted: ["ଅଭିନନ୍ଦନ!", "ଆପଣଙ୍କ ଅନୁରୋଧ ସମୀକ୍ଷା ପାଇଁ ପଠାଯାଇଛି।"],
    organisationSubmitted: ["ଟିମ୍‌କୁ ଅଭିନନ୍ଦନ!", "ପଞ୍ଜୀକରଣ ସମୀକ୍ଷା ପାଇଁ ପଠାଯାଇଛି।"],
    approved: ["ଅଭିନନ୍ଦନ!", "ଆପଣଙ୍କ ଆବେଦନ ଅନୁମୋଦିତ ହୋଇଛି।"],
    volunteerDashboard: ["ନମସ୍କାର!", "ପ୍ରୋଫାଇଲ ଅଦ୍ୟତନ କରନ୍ତୁ ଏବଂ ସୁଯୋଗ ଖୋଜନ୍ତୁ।"],
    organisationDashboard: ["ନମସ୍କାର, ଟିମ୍!", "ଏଠାରେ କାର୍ଯ୍ୟକ୍ରମ ଓ ଆବେଦନ ପରିଚାଳନା କରନ୍ତୁ।"],
    driveScope: ["କାର୍ଯ୍ୟକ୍ରମ ଯୋଜନା କରନ୍ତୁ", "ଏକ ସ୍ପଷ୍ଟ ନାମ ଓ ଶ୍ରେଣୀ ବାଛନ୍ତୁ।"],
    driveLogistics: ["ବ୍ୟବସ୍ଥାର ବିବରଣୀ ଦିଅନ୍ତୁ", "ତାରିଖ, ସ୍ଥାନ ଓ ସ୍ୱେଚ୍ଛାସେବୀଙ୍କ ସଂଖ୍ୟା ଦିଅନ୍ତୁ।"],
    driveDescription: ["ସୁଯୋଗ ବିଷୟରେ ଲେଖନ୍ତୁ", "କାମର ବିବରଣୀ ଲେଖି ପଠାଇବା ପୂର୍ବରୁ ଯାଞ୍ଚ କରନ୍ତୁ।"],
    applicantReview: ["ଆବେଦନ ସମୀକ୍ଷା କରନ୍ତୁ", "ସ୍ୱେଚ୍ଛାସେବୀଙ୍କ ବିବରଣୀ ପଢ଼ି ନିଷ୍ପତ୍ତି ଲେଖନ୍ତୁ।"],
    inviteVolunteers: ["ସ୍ୱେଚ୍ଛାସେବୀଙ୍କୁ ଆମନ୍ତ୍ରଣ କରନ୍ତୁ", "ଯୋଗ୍ୟ ସ୍ୱେଚ୍ଛାସେବୀଙ୍କୁ ବାଛି ଆମନ୍ତ୍ରଣ କରନ୍ତୁ।"],
    profileEditing: ["ପ୍ରୋଫାଇଲ ସମ୍ପାଦନ କରନ୍ତୁ", "ଦକ୍ଷତା ଓ ଅନୁଭବ ଅଦ୍ୟତନ କରି ସେଭ୍ କରନ୍ତୁ।"],
    profileIncomplete: ["ପ୍ରୋଫାଇଲ ପୂରଣ କରନ୍ତୁ", "ବାକି ବିବରଣୀ ଦେଇ ନିଜ ଅନୁଭବ ଜଣାନ୍ତୁ।"],
    profileSaved: ["ପ୍ରୋଫାଇଲ ସେଭ୍ ହେଲା!", "ଆପଣଙ୍କ ନୂଆ ବିବରଣୀ ସେଭ୍ ହୋଇଛି।"],
    applicationsActive: ["ସକ୍ରିୟ ଆବେଦନ", "ସମୀକ୍ଷା ଚାଲିଥିବା ଆବେଦନର ସ୍ଥିତି ଦେଖନ୍ତୁ।"],
    applicationsSelected: ["ଚୟନ ହୋଇଥିବା ଆବେଦନ", "ଚୟନ ହୋଇଥିବା କାର୍ଯ୍ୟକ୍ରମର ବିବରଣୀ ଦେଖନ୍ତୁ।"],
    applicationsCompleted: ["ସମ୍ପୂର୍ଣ୍ଣ ଆବେଦନ", "ଶେଷ ହୋଇଥିବା କାର୍ଯ୍ୟ ଓ ସେବା ବିବରଣୀ ଦେଖନ୍ତୁ।"],
    applicationsClosed: ["ବନ୍ଦ ଆବେଦନ", "ବନ୍ଦ ଆବେଦନ ଦେଖନ୍ତୁ କିମ୍ବା ନୂଆ ସୁଯୋଗ ଖୋଜନ୍ତୁ।"],
    badgesEarned: ["ଅର୍ଜିତ ବ୍ୟାଜ୍", "ଏହି ବ୍ୟାଜ୍ ଆପଣଙ୍କ ଯାଞ୍ଚିତ ସେବାକୁ ଦର୍ଶାଏ।"],
    badgesUnearned: ["ପରବର୍ତ୍ତୀ ବ୍ୟାଜ୍", "ଆଗାମୀ ବ୍ୟାଜ୍ ଦେଖନ୍ତୁ।"],
    opportunities: ["ପରବର୍ତ୍ତୀ ସୁଯୋଗ ଖୋଜନ୍ତୁ", "ବିଷୟ କିମ୍ବା ସ୍ଥାନ ଦ୍ୱାରା ଖୋଜନ୍ତୁ।"],
    badges: ["ପ୍ରଗତି ପାଳନ କରନ୍ତୁ!", "ଯାଞ୍ଚିତ ସେବା ଦ୍ୱାରା ବ୍ୟାଜ୍ ଅର୍ଜନ କରନ୍ତୁ।"],
    applicationSubmitted: ["ଆବେଦନ ପଠାଗଲା!", "ସଂସ୍ଥା ଆପଣଙ୍କ ଆବେଦନ ସମୀକ୍ଷା କରିବ।"],
    applications: ["ଆବେଦନର ସ୍ଥିତି ଦେଖନ୍ତୁ", "ଏଠାରେ ସଂସ୍ଥାର ଅପଡେଟ୍ ଦେଖନ୍ତୁ।"],
    profile: ["ନିଜ ପ୍ରୋଫାଇଲ ପୂରଣ କରନ୍ତୁ", "ନିଜ ଦକ୍ଷତା ଓ ଅନୁଭବ ଯୋଡନ୍ତୁ।"],
    organisationProfile: ["ବିବରଣୀ ଅଦ୍ୟତନ କରନ୍ତୁ", "ସଂସ୍ଥାର ତଥ୍ୟ ଓ ଦସ୍ତାବିଜ ଦେଖନ୍ତୁ।"],
  },
};

const LumiContext = createContext<((message: LumiMessage | null) => void) | null>(null);

/** Pages can replace the default greeting, including after a successful action. */
export function LumiGuide({ message }: { message: LumiMessage }) {
  const setMessage = useContext(LumiContext);
  useEffect(() => {
    if (!setMessage) return;
    setMessage(message);
    return () => setMessage(null);
  }, [message, setMessage]);
  return null;
}

function messageForPath(path: string): LumiMessage {
  if (path === "/") return "home";
  if (path.startsWith("/login")) return "login";
  if (path.startsWith("/signup/volunteer/pending-approval")) return "volunteerSubmitted";
  if (path.startsWith("/signup/volunteer/approved")) return "approved";
  if (path.startsWith("/signup/volunteer")) return "volunteer";
  if (path.startsWith("/signup/organisation")) return "organisation";
  if (path.startsWith("/signup/mentor")) return "mentor";
  if (path.startsWith("/organisation/dashboard")) return "organisationDashboard";
  if (path.startsWith("/organisation/profile")) return "organisationProfile";
  if (path.startsWith("/volunteer/dashboard")) return "volunteerDashboard";
  if (path.startsWith("/volunteer/badges") || path.startsWith("/volunteer/certificates")) return "badges";
  if (path.startsWith("/volunteer/applications")) return "applications";
  if (path.startsWith("/volunteer/profile")) return "profile";
  if (path.startsWith("/opportunities")) return "opportunities";
  return "home";
}

function LumiAssistant({ override }: { override: LumiMessage | null }) {
  const pathname = usePathname();
  const message = override ?? messageForPath(pathname ?? "/");
  const { language } = useLanguage();
  const compact = useSyncExternalStore(subscribeToCompactScreen, getCompactScreen, getServerCompactScreen);
  const [openChoice, setOpenChoice] = useState<boolean | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const widget = useRef<HTMLElement>(null);
  const open = openChoice ?? !compact;
  const [englishTitle, englishText, pose] = messages[message];
  const translated = language === "en" ? undefined : greetings[language]?.[message];
  useEffect(() => {
    if (!open) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && widget.current?.contains(document.activeElement)) {
        setOpenChoice(false);
        launcher.current?.focus();
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open]);

  function closeGuide() {
    setOpenChoice(false);
    launcher.current?.focus();
  }

  return (
    <aside ref={widget} aria-label="Lumi helper" className="lumi-widget" data-lumi-context={message}>
      {open && (
        <div id="lumi-guide-panel" className="lumi-panel">
          <div className="lumi-panel-top">
            <span className="lumi-label"><MessageCircle size={15} aria-hidden="true" /> Lumi</span>
            <button type="button" className="lumi-close" onClick={closeGuide} aria-label="Minimize Lumi">
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <p className="lumi-title">{translated?.[0] ?? englishTitle}</p>
          <p className="lumi-description">{translated?.[1] ?? englishText}</p>
        </div>
      )}
      <button
        ref={launcher}
        type="button"
        className="lumi-launcher"
        aria-label={open ? "Minimize Lumi helper" : "Open Lumi helper"}
        aria-expanded={open}
        aria-controls={open ? "lumi-guide-panel" : undefined}
        onClick={() => setOpenChoice(!open)}
      >
        <Lumi pose={pose} className="lumi-mascot" />
        {!open && <span className="lumi-launcher-label">Lumi</span>}
      </button>
    </aside>
  );
}

export function LumiAssistantProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<LumiMessage | null>(null);
  return (
    <LumiContext.Provider value={setMessage}>
      {children}
      <Suspense fallback={null}>
        <LumiAssistant override={message} />
      </Suspense>
    </LumiContext.Provider>
  );
}
