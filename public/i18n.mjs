import { extra } from './locales.mjs';

export const voiceProviderNames = { wispr: 'Wispr Flow', sarvam: 'Sarvam AI' };

export const languages = {
  hi: ['हिंदी', 'hi-IN', 'हिंदी में बात करने के लिए बीच वाला बड़ा बटन दबाइए।'],
  ta: ['தமிழ்', 'ta-IN', 'தமிழில் பேச நடுவில் உள்ள பெரிய பொத்தானை அழுத்துங்கள்.'],
  bn: ['বাংলা', 'bn-IN', 'বাংলায় কথা বলতে মাঝের বড় বোতামটি চাপুন।'],
  or: ['ଓଡ଼ିଆ', 'or-IN', 'ଓଡ଼ିଆରେ କଥା ହେବାକୁ ମଝିର ବଡ଼ ବଟନ୍ ଦବାନ୍ତୁ।'],
  te: ['తెలుగు', 'te-IN', 'తెలుగులో మాట్లాడేందుకు మధ్యలోని పెద్ద బటన్‌ను నొక్కండి.'],
  kn: ['ಕನ್ನಡ', 'kn-IN', 'ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಲು ಮಧ್ಯದ ದೊಡ್ಡ ಗುಂಡಿಯನ್ನು ಒತ್ತಿ.'],
  mr: ['मराठी', 'mr-IN', 'मराठीत बोलण्यासाठी मधले मोठे बटण दाबा.'],
  ml: ['മലയാളം', 'ml-IN', 'മലയാളത്തിൽ സംസാരിക്കാൻ നടുവിലെ വലിയ ബട്ടൺ അമർത്തുക.'],
  en: ['English', 'en-IN', 'To speak in English, press the big button in the middle.']
};
export const inviteHindi = 'सुनीता, लिंक खोलिए। बीच में जो बड़ा बटन दिखेगा, उसे दबाइए। फिर आवाज़ आपको आगे बताएगी।';

const rows = `
headline1|Your work,|आपका काम,|உங்கள் வேலை,
headline2|in your words.|आपकी ज़ुबानी।|உங்கள் சொற்களில்.
intro|Keep a voice record of what you were promised, what you were paid, and what happened at work.|काम पर क्या तय हुआ, कितना मिला और क्या हुआ, अपनी आवाज़ में दर्ज करें।|வேலையில் என்ன வாக்குறுதி கிடைத்தது, எவ்வளவு ஊதியம் பெற்றீர்கள், என்ன நடந்தது என்பதை குரலில் பதிவு செய்யுங்கள்.
joinDemo|Join demo organisation|डेमो संस्था से जुड़ें|மாதிரி அமைப்பில் சேருங்கள்
resume|Resume demo|डेमो जारी रखें|மாதிரியைத் தொடருங்கள்
fiction|Fictional demo. Use sample details only.|काल्पनिक डेमो। केवल नमूने की जानकारी का उपयोग करें।|கற்பனை மாதிரி. மாதிரித் தகவலை மட்டும் பயன்படுத்துங்கள்.
voiceFirst|Voice-first|आवाज़ से शुरू करें|குரல் வழி
hearInvite|Hear the voice invite|आवाज़ वाला न्योता सुनें|குரல் அழைப்பைக் கேளுங்கள்
inviteCaption|Play the invite Sunita gets with her link.|लिंक के साथ सुनीता को मिला न्योता सुनें।|இணைப்புடன் சுனிதாவுக்கு வரும் அழைப்பைக் கேளுங்கள்.
invite|Share demo invite|डेमो का न्योता भेजें|மாதிரி அழைப்பைப் பகிருங்கள்
links|Demo role links|डेमो की भूमिका के लिंक|மாதிரிப் பாத்திர இணைப்புகள்
demoId|Demo ID|डेमो आईडी|மாதிரி அடையாளம்
room|Tiruppur Worker Support|तिरुप्पुर मज़दूर सहायता|திருப்பூர் தொழிலாளர் உதவி
feature1|Speak your terms|अपनी शर्तें बोलें|உங்கள் நிபந்தனைகளைச் சொல்லுங்கள்
feature1Body|Record pay and hours in your language.|अपने वेतन और घंटे अपनी भाषा में दर्ज करें।|ஊதியம் மற்றும் நேரத்தை உங்கள் மொழியில் பதிவு செய்யுங்கள்.
feature2|Confirm together|मिलकर पक्का करें|இருவரும் உறுதிப்படுத்துங்கள்
feature2Body|Hear the agreement in each person’s language.|समझौता दोनों की भाषा में सुनें।|ஒப்பந்தத்தை அவரவர் மொழியில் கேளுங்கள்.
feature3|Share by choice|अपनी मर्ज़ी से साझा करें|விருப்பத்துடன் பகிருங்கள்
feature3Body|Choose what a caseworker can see.|तय करें कि सहायता कर्मी क्या देख सके।|உதவிப் பணியாளர் பார்க்கக்கூடியவற்றைத் தேர்வு செய்யுங்கள்.
hackathon|Scaler × Wispr Flow hackathon|Scaler × Wispr Flow हैकाथॉन|Scaler × Wispr Flow ஹேக்கத்தான்
language|Language|भाषा|மொழி
languageTitle|Choose your language|अपनी भाषा चुनें|உங்கள் மொழியைத் தேர்வு செய்யுங்கள்
tapStart|Tap the speaker to hear your language.|अपनी भाषा सुनने के लिए स्पीकर दबाएँ।|உங்கள் மொழியைக் கேட்க ஒலிபெருக்கியை அழுத்துங்கள்.
tapSelect|Press the same button to choose this language.|यह भाषा चुनने के लिए वही बटन दबाएँ।|இந்த மொழியைத் தேர்ந்தெடுக்க அதே பொத்தானை அழுத்துங்கள்.
languageSelected|We’ll speak in {language}.|अब हम {language} में बात करेंगे।|இனி {language} மொழியில் பேசுவோம்.
skip|Skip voice initialization|आवाज़ वाला सेटअप छोड़ें|குரல் அமைப்பைத் தவிருங்கள்
chooseManual|Choose from the list|सूची से चुनें|பட்டியலிலிருந்து தேர்ந்தெடுங்கள்
joinTitle|Join your organisation|अपनी संस्था से जुड़ें|உங்கள் அமைப்பில் சேருங்கள்
joinPrompt|This is {room}. Would you like to join?|यह {room} है। क्या आप जुड़ना चाहते हैं?|இது {room}. நீங்கள் சேர விரும்புகிறீர்களா?
join|Join|जुड़ें|சேருங்கள்
back|Back|वापस|பின்னால்
home|Home|मुख्य पेज|முகப்பு
stop|Stop|रोकें|நிறுத்துங்கள்
repeat|Repeat|फिर सुनें|மீண்டும் கேளுங்கள்
next|Next|अगला|அடுத்து
hear|Read aloud|बोलकर सुनाएँ|உரக்கப் படியுங்கள்
select|Choose|चुनें|தேர்வு செய்யுங்கள்
close|Close|बंद करें|மூடுங்கள்
copy|Copy link|लिंक कॉपी करें|இணைப்பை நகலெடுங்கள்
copied|Link copied|लिंक कॉपी हो गया|இணைப்பு நகலெடுக்கப்பட்டது
copyFailed|Select the link and copy it.|लिंक चुनकर कॉपी करें।|இணைப்பைத் தேர்வு செய்து நகலெடுங்கள்.
downloadVoice|Download Hindi voice note|हिंदी का आवाज़ संदेश डाउनलोड करें|இந்தி குரல் குறிப்பைப் பதிவிறக்குங்கள்
shareInvite|Share invite and voice note|न्योता और आवाज़ संदेश साझा करें|அழைப்பையும் குரல் குறிப்பையும் பகிருங்கள்
consentTitle|Use your microphone?|माइक्रोफ़ोन इस्तेमाल करें?|ஒலிவாங்கியைப் பயன்படுத்தலாமா?
explain|If you allow the microphone, Zubaan sends the clip to {provider} to turn it into text. You can check and correct the text. Zubaan saves audio only if you separately choose to keep it.|माइक्रोफ़ोन की अनुमति देने पर ज़ुबान आपकी आवाज़ {provider} को भेजता है, ताकि वह उसे लिख सके। आप लिखा हुआ देख और सुधार सकते हैं। ज़ुबान आवाज़ तभी सहेजता है जब आप अलग से चुनते हैं।|ஒலிவாங்கியை அனுமதித்தால், குரலை எழுத்தாக மாற்ற Zubaan அதை {provider}க்கு அனுப்பும். எழுத்தைப் பார்த்துத் திருத்தலாம். தனியே தேர்வு செய்தால் மட்டுமே Zubaan ஒலியைச் சேமிக்கும்.
allow|I allow transcription|मैं आवाज़ को लिखने की अनुमति देता/देती हूँ|எழுத்தாக்கத்தை அனுமதிக்கிறேன்
manual|Continue without microphone|बिना माइक्रोफ़ोन जारी रखें|ஒலிவாங்கி இல்லாமல் தொடருங்கள்
keyNotSet|Wispr key not set. You can type your answer.|Wispr API कुंजी सेट नहीं है। आप जवाब लिख सकते हैं।|Wispr API விசை அமைக்கப்படவில்லை. பதிலைத் தட்டச்சு செய்யலாம்.
keyRejected|{provider} rejected the API key. You can type your answer.|{provider} ने API कुंजी स्वीकार नहीं की। आप जवाब लिख सकते हैं।|{provider} API விசையை ஏற்கவில்லை. பதிலைத் தட்டச்சு செய்யலாம்.
voiceTimeout|{provider} took too long. Try again or type your answer.|{provider} से समय पर जवाब नहीं मिला। फिर कोशिश करें या जवाब लिखें।|{provider} பதிலளிக்கத் தாமதமானது. மீண்டும் முயலுங்கள் அல்லது பதிலைத் தட்டச்சு செய்யுங்கள்.
voiceCredits|{provider} credits ran out. You can type your answer.|{provider} के क्रेडिट खत्म हो गए हैं। आप जवाब लिख सकते हैं।|{provider} கிரெடிட்கள் தீர்ந்துவிட்டன. பதிலைத் தட்டச்சு செய்யலாம்.
roleTitle|How are you here?|आप यहाँ किस भूमिका में हैं?|நீங்கள் இங்கு எந்தப் பொறுப்பில் இருக்கிறீர்கள்?
rolePrompt|Do you work here, give people work, or help workers?|आप यहाँ काम करते हैं, काम देते हैं, या मज़दूरों की मदद करते हैं?|நீங்கள் இங்கு வேலை செய்கிறீர்களா, வேலை கொடுக்கிறீர்களா, அல்லது தொழிலாளர்களுக்கு உதவுகிறீர்களா?
roleSuggested|I heard {role}. Is that right?|मैंने {role} सुना। क्या यह सही है?|{role} என்று கேட்டேன். சரியா?
worker|Worker|मज़दूर|தொழிலாளர்
employer|Employer|काम देने वाला|வேலை வழங்குபவர்
caseworker|Caseworker|सहायता कर्मी|வழக்கு உதவிப் பணியாளர்
trained|Trained caseworker demo|प्रशिक्षित सहायता कर्मी का डेमो|பயிற்சி பெற்ற உதவிப் பணியாளர் மாதிரி
workerName|Sunita|सुनीता|சுனிதா
employerName|Murugan|मुरुगन|முருகன்
workerTitle|Your work record|आपका काम का रिकॉर्ड|உங்கள் வேலைப் பதிவு
workerIntro|What would you like to do, {name}?|आप क्या करना चाहते हैं, {name}?|{name}, என்ன செய்ய விரும்புகிறீர்கள்?
voiceMenu|Say what you want to do|बताएँ कि आप क्या करना चाहते हैं|என்ன செய்ய வேண்டும் என்று சொல்லுங்கள்
job|Record a job|काम दर्ज करें|வேலையைப் பதிவு செய்யுங்கள்
payment|Report pay|मिला वेतन दर्ज करें|பெற்ற ஊதியத்தைப் பதிவு செய்யுங்கள்
problem|Describe a problem|समस्या बताएँ|சிக்கலைச் சொல்லுங்கள்
history|Hear my record|मेरा रिकॉर्ड सुनें|என் பதிவைக் கேளுங்கள்
help|Ask for help|मदद माँगें|உதவி கேளுங்கள்
agreement|Job agreement|काम की तय शर्तें|வேலை ஒப்பந்தம்
paymentEntry|Pay received|मिला वेतन|பெற்ற ஊதியம்
report|Private report|निजी रिपोर्ट|தனிப்பட்ட புகார்
caseFile|Bilingual case file|दो भाषाओं वाली केस फ़ाइल|இருமொழி வழக்குக் கோப்பு
private|Private to you|सिर्फ़ आपके लिए|உங்களுக்கு மட்டும்
confirmed|Confirmed by both|दोनों ने पक्का किया|இருவரும் உறுதிப்படுத்தினர்
waiting|Awaiting employer|काम देने वाले के जवाब का इंतज़ार|வேலை வழங்குபவர் பதிலுக்காகக் காத்திருக்கிறது
disputed|Different accounts|दो अलग-अलग बयान|இரு வேறு பதிவுகள்
workerReported|Worker-reported|मज़दूर ने बताया|தொழிலாளர் தெரிவித்தது
shareNow|Review what to share|क्या साझा करना है, देखें|பகிர வேண்டியவற்றைச் சரிபாருங்கள்
shared|Shared with caseworker|सहायता कर्मी से साझा किया गया|உதவிப் பணியாளருடன் பகிரப்பட்டது
keepPrivate|Keep private|निजी रखें|தனிப்பட்டதாக வையுங்கள்
revoke|Stop sharing|साझा करना रोकें|பகிர்வதை நிறுத்துங்கள்
revokePrompt|Remove the shared case file?|साझा केस फ़ाइल हटाएँ?|பகிர்ந்த வழக்குக் கோப்பை அகற்றலாமா?
noRecord|Your record is empty.|अभी कोई रिकॉर्ड नहीं है।|உங்கள் பதிவு காலியாக உள்ளது.
noAgreement|No wage agreement saved yet.|अभी कोई वेतन समझौता दर्ज नहीं है।|ஊதிய ஒப்பந்தம் இன்னும் சேமிக்கப்படவில்லை.
savedReports|Saved reports|सहेजी गई रिपोर्टें|சேமித்த புகார்கள்
noCase|Nothing shared yet|अभी कुछ साझा नहीं हुआ|இன்னும் எதுவும் பகிரப்படவில்லை
noCaseBody|Sunita chooses which entries this caseworker can see.|सुनीता चुनती हैं कि सहायता कर्मी कौन-से रिकॉर्ड देख सकें।|இந்த உதவிப் பணியாளர் பார்க்கும் பதிவுகளை சுனிதா தேர்வு செய்கிறார்.
noEmployer|No agreement waiting|कोई शर्त पुष्टि के लिए नहीं आई|உறுதி செய்ய ஒப்பந்தம் ஏதும் வரவில்லை
noEmployerBody|When Sunita gives permission, her terms will appear here.|सुनीता की अनुमति मिलने पर उनकी शर्तें यहाँ दिखेंगी।|சுனிதா அனுமதித்ததும் அவருடைய நிபந்தனைகள் இங்கு காட்டப்படும்.
employerTitle|Review Sunita’s terms|सुनीता की शर्तें देखें|சுனிதாவின் நிபந்தனைகளைச் சரிபாருங்கள்
employerReview|Please confirm the terms Sunita shared.|सुनीता ने जो शर्तें भेजी हैं, उन्हें पक्का करें।|சுனிதா பகிர்ந்த நிபந்தனைகளை உறுதிப்படுத்துங்கள்.
employerQuestion|Do you agree?|क्या आप सहमत हैं?|சரியா?
employerAnswer|Reply to Sunita’s terms|सुनीता की शर्तों का जवाब दें|சுனிதாவின் நிபந்தனைகளுக்குப் பதிலளியுங்கள்
employerPermission|Send these terms to Murugan in Tamil for confirmation?|इन शर्तों को पक्का करने के लिए मुरुगन को तमिल में भेजें?|முருகன் உறுதிப்படுத்த இந்த நிபந்தனைகளைத் தமிழில் அனுப்பலாமா?
sendTerms|Approve and request confirmation|अनुमति दें और पुष्टि माँगें|அனுமதித்து உறுதிப்படுத்தக் கோருங்கள்
jobPrompt|How much did they say they'd pay you? And how many hours will you work?|काम के लिए कितने रुपये तय हुए? और कितने घंटे काम करना है?|எவ்வளவு சம்பளம் தருவதாகச் சொன்னார்கள்? எத்தனை மணி நேரம் வேலை செய்ய வேண்டும்?
paymentPrompt|Tell me when you worked and how much you received.|बताएँ आपने कब काम किया और कितने रुपये मिले।|எப்போது வேலை செய்தீர்கள், எவ்வளவு பெற்றீர்கள் என்று சொல்லுங்கள்.
amount|Pay amount|वेतन की रकम|ஊதியத் தொகை
hours|Shift hours|शिफ्ट के घंटे|வேலை நேரம்
workplace|Workplace|काम की जगह|பணியிடம்
start|Start date|काम शुरू होने की तारीख|தொடங்கிய தேதி
payday|Payday|वेतन मिलने का दिन|ஊதிய நாள்
overtime|Overtime|अतिरिक्त काम|கூடுதல் நேரம்
deductions|Deductions|कटौती|பிடித்தம்
date|Date|तारीख|தேதி
shift|Shift worked|कितनी शिफ्ट की|வேலை செய்த நேரம்
full|Full shift|पूरी शिफ्ट|முழு வேலை நேரம்
partial|Part of shift|शिफ्ट का कुछ हिस्सा|பகுதி வேலை நேரம்
reason|Explanation|बताया गया कारण|விளக்கம்
amountQ|How many rupees were you promised?|कितने रुपये तय हुए थे?|எத்தனை ரூபாய் தருவதாகச் சொன்னார்கள்?
paidQ|How many rupees did you receive?|कितने रुपये मिले?|எத்தனை ரூபாய் பெற்றீர்கள்?
hoursQ|How many hours is the shift?|शिफ्ट कितने घंटे की है?|வேலை நேரம் எத்தனை மணி நேரம்?
workplaceQ|What is the name of the workplace?|काम की जगह का नाम क्या है?|பணியிடத்தின் பெயர் என்ன?
startQ|When did the job start? Say or type the day, month, and year.|काम कब शुरू हुआ? दिन, महीना और साल बोलें या लिखें।|வேலை எப்போது தொடங்கியது? நாள், மாதம், ஆண்டைச் சொல்லுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.
paydayQ|When is payday?|वेतन कब मिलेगा?|ஊதியம் எப்போது கிடைக்கும்?
overtimeQ|What did you agree about overtime?|अतिरिक्त काम के बारे में क्या तय हुआ?|கூடுதல் வேலை நேரம் பற்றி என்ன ஒப்புக்கொண்டீர்கள்?
deductionsQ|What deductions were agreed?|क्या कटौती तय हुई थी?|என்ன பிடித்தங்கள் ஒப்புக்கொள்ளப்பட்டன?
dateQ|What date was it? Say or type the day, month, and year.|यह किस तारीख को था? दिन, महीना और साल बोलें या लिखें।|அது என்ன தேதி? நாள், மாதம், ஆண்டைச் சொல்லுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.
shiftQ|Did you work the full shift?|क्या आपने पूरी शिफ्ट काम किया?|முழு வேலை நேரமும் வேலை செய்தீர்களா?
reasonQ|Did anyone explain the {difference} difference?|क्या किसी ने {difference} कम मिलने की वजह बताई?|{difference} வேறுபாட்டுக்கு யாராவது காரணம் சொன்னார்களா?
unknown|I don’t know|पता नहीं|தெரியவில்லை
none|None|कोई नहीं|எதுவுமில்லை
notExplained|No explanation given|कोई वजह नहीं बताई|காரணம் சொல்லப்படவில்லை
monday|Monday|सोमवार|திங்கட்கிழமை
tuesday|Tuesday|मंगलवार|செவ்வாய்க்கிழமை
wednesday|Wednesday|बुधवार|புதன்கிழமை
thursday|Thursday|गुरुवार|வியாழக்கிழமை
friday|Friday|शुक्रवार|வெள்ளிக்கிழமை
saturday|Saturday|शनिवार|சனிக்கிழமை
sunday|Sunday|रविवार|ஞாயிற்றுக்கிழமை
confirm|Yes, that’s right|हाँ, सही है|ஆம், சரிதான்
correct|Correct a detail|एक बात सुधारें|ஒரு விவரத்தைத் திருத்துங்கள்
review|Check what I heard|मैंने जो सुना, उसे जाँचें|நான் கேட்டதைச் சரிபாருங்கள்
correction|What should change?|क्या बदलना है?|எதை மாற்ற வேண்டும்?
screenReadback|Here’s what I heard.|मैंने यह सुना।|நான் கேட்டது இதோ.
heard|I heard “{text}”.|मैंने “{text}” सुना।|“{text}” என்று கேட்டேன்.
useText|Use this answer|यह जवाब इस्तेमाल करें|இந்தப் பதிலைப் பயன்படுத்துங்கள்
typeReply|Type your answer|अपना जवाब लिखें|உங்கள் பதிலைத் தட்டச்சு செய்யுங்கள்
keypad|Use keypad|कीपैड इस्तेमाल करें|விசைப்பலகையைப் பயன்படுத்துங்கள்
resumeLater|Resume later|बाद में जारी रखें|பிறகு தொடருங்கள்
mic|Start recording|रिकॉर्डिंग शुरू करें|பதிவைத் தொடங்குங்கள்
stopRecording|Stop recording|रिकॉर्डिंग रोकें|பதிவை நிறுத்துங்கள்
openingMic|Opening microphone…|माइक्रोफ़ोन चालू हो रहा है…|ஒலிவாங்கி திறக்கப்படுகிறது…
listening|Recording. Speak now.|रिकॉर्डिंग चालू है। अब बोलें।|பதிவு நடக்கிறது. இப்போது பேசுங்கள்.
working|Transcribing…|लिखा जा रहा है…|எழுத்தாக்குகிறது…
micDenied|Microphone is unavailable. You can choose or type an answer.|माइक्रोफ़ोन उपलब्ध नहीं है। जवाब चुनें या लिखें।|ஒலிவாங்கி கிடைக்கவில்லை. பதிலைத் தேர்வு செய்யலாம் அல்லது தட்டச்சு செய்யலாம்.
silence|I didn’t hear a reply. Let’s try again.|कोई जवाब सुनाई नहीं दिया। फिर से बोलें।|பதில் கேட்கவில்லை. மீண்டும் முயற்சி செய்யுங்கள்.
unclear|I couldn’t make that out.|जवाब साफ़ नहीं सुनाई दिया।|தெளிவாகக் கேட்கவில்லை.
unclearName|I heard “{text}”. Please say just the workplace name.|मैंने “{text}” सुना। सिर्फ़ काम की जगह का नाम बताएँ।|“{text}” என்று கேட்டேன். பணியிடத்தின் பெயரை மட்டும் சொல்லுங்கள்.
fallback|Try the keypad, type, or come back later.|कीपैड का इस्तेमाल करें, लिखें, या बाद में लौटें।|விசைப்பலகையைப் பயன்படுத்துங்கள், தட்டச்சு செய்யுங்கள் அல்லது பிறகு வாருங்கள்.
ttsUnavailable|Spoken audio is unavailable on this device. The prompt is shown here.|इस डिवाइस पर बोलकर सुनाना उपलब्ध नहीं है। सवाल यहाँ लिखा है।|இந்தச் சாதனத்தில் குரல் கிடைக்கவில்லை. கேள்வி இங்கே காட்டப்பட்டுள்ளது.
retention|Keep audio privately with this entry|इस रिकॉर्ड के साथ आवाज़ निजी रूप से रखें|இந்தப் பதிவுடன் ஒலியைத் தனியாகச் சேமியுங்கள்
recording|Recording|आवाज़ की रिकॉर्डिंग|ஒலிப்பதிவு
useSample|Play and use sample|नमूना सुनें और इस्तेमाल करें|மாதிரியைக் கேட்டுப் பயன்படுத்துங்கள்
moreSamples|More sample replies|और नमूना जवाब|மேலும் மாதிரிப் பதில்கள்
changeSample|Use a different sample|दूसरा नमूना इस्तेमाल करें|வேறு மாதிரியைப் பயன்படுத்துங்கள்
unpaid|Unpaid wages|बकाया वेतन|செலுத்தப்படாத ஊதியம்
forced|Forced overtime|ज़बरदस्ती अतिरिक्त काम|கட்டாயக் கூடுதல் வேலை
injury|Injury|चोट|காயம்
harassment|Harassment|उत्पीड़न|துன்புறுத்தல்
otherConcern|Other work concern|काम की कोई और परेशानी|வேலையில் வேறு கவலை
workCheckIn|Is there anything else at work that’s causing you trouble or concern?|क्या काम पर कोई और परेशानी या चिंता है?|வேலையில் வேறு ஏதாவது சிக்கல் அல்லது கவலை இருக்கிறதா?
checkInConcern|Describe a concern|परेशानी बताएँ|சிக்கலைச் சொல்லுங்கள்
checkInDone|No, I’m done|नहीं, बस इतना ही|இல்லை, அவ்வளவுதான்
problemPrompt|What kind of problem would you like to record?|आप किस तरह की समस्या दर्ज करना चाहते हैं?|எந்த வகையான சிக்கலைப் பதிவு செய்ய விரும்புகிறீர்கள்?
details|What happened?|क्या हुआ?|என்ன நடந்தது?
place|Where did it happen?|यह कहाँ हुआ?|எங்கே நடந்தது?
who|Who was involved?|कौन शामिल था?|யார் சம்பந்தப்பட்டிருந்தார்கள்?
sensitive|I agree to share the selected sensitive reports with the trained caseworker.|मैं चुनी हुई संवेदनशील रिपोर्ट प्रशिक्षित सहायता कर्मी से साझा करने की अनुमति देता/देती हूँ।|தேர்ந்தெடுத்த உணர்வுபூர்வ புகார்களைப் பயிற்சி பெற்ற உதவிப் பணியாளருடன் பகிர ஒப்புக்கொள்கிறேன்.
shareIntro|Choose the entries the caseworker can see. Choose recordings separately.|सहायता कर्मी को दिखाने वाले रिकॉर्ड चुनें। रिकॉर्डिंग अलग से चुनें।|உதவிப் பணியாளர் பார்க்க வேண்டிய பதிவுகளைத் தேர்வு செய்யுங்கள். ஒலிப்பதிவுகளைத் தனியாகத் தேர்ந்தெடுங்கள்.
includeAudio|Include saved recording|सहेजी हुई रिकॉर्डिंग शामिल करें|சேமித்த ஒலிப்பதிவைச் சேர்க்கவும்
callback|Is it safe for the caseworker to call you back?|क्या सहायता कर्मी का आपको फ़ोन करना सुरक्षित है?|உதவிப் பணியாளர் திரும்ப அழைப்பது பாதுகாப்பானதா?
callbackYes|Yes, a callback is safe|हाँ, वापस फ़ोन करना सुरक्षित है|ஆம், திரும்ப அழைக்கலாம்
callbackNo|No callback|वापस फ़ोन न करें|திரும்ப அழைக்க வேண்டாம்
approveShare|Approve and share|मंज़ूरी देकर साझा करें|ஒப்புதல் அளித்துப் பகிருங்கள்
agreed|Agreed|तय वेतन|ஒப்புக்கொண்டது
reported|Reported|मिला वेतन|தெரிவித்தது
difference|Difference|अंतर|வேறுபாடு
workerAccount|Sunita’s account|सुनीता की बात|சுனிதாவின் பதிவு
employerAccount|Murugan’s account|मुरुगन की बात|முருகனின் பதிவு
englishField|English wording for the bilingual file|दो भाषाओं वाली फ़ाइल के लिए अंग्रेज़ी में लिखें|இருமொழிக் கோப்புக்கான ஆங்கில உரை
translationMissing|English wording to be added|अंग्रेज़ी लिखना बाकी है|ஆங்கில உரை சேர்க்கப்பட வேண்டும்
translationHelp|Add English wording for any free-text detail you want translated in the case file.|केस फ़ाइल में जिस जानकारी का अनुवाद चाहिए, उसे अंग्रेज़ी में भी लिख सकते हैं।|வழக்குக் கோப்பில் மொழிபெயர்க்க வேண்டிய விவரத்திற்கு ஆங்கில உரையைச் சேர்க்கலாம்.
translationSharing|Zubaan uses Sarvam AI to translate the text you share.|ज़ुबान आपके साझा किए गए लिखित विवरण का अनुवाद Sarvam AI से करवाता है।|நீங்கள் பகிரும் உரையை மொழிபெயர்க்க Zubaan, Sarvam AI ஐப் பயன்படுத்துகிறது.
translationLoading|Translating shared records…|साझा रिकॉर्ड का अनुवाद हो रहा है…|பகிர்ந்த பதிவுகள் மொழிபெயர்க்கப்படுகின்றன…
translationFailed|Translation is unavailable. The original wording is shown.|अनुवाद उपलब्ध नहीं है। मूल शब्द दिखाए गए हैं।|மொழிபெயர்ப்பு கிடைக்கவில்லை. அசல் சொற்கள் காட்டப்பட்டுள்ளன.
translationKeyNotSet|Sarvam key not set. The original wording is shown.|Sarvam API कुंजी सेट नहीं है। मूल शब्द दिखाए गए हैं।|Sarvam API விசை அமைக்கப்படவில்லை. அசல் சொற்கள் காட்டப்பட்டுள்ளன.
originalAgreement|Original agreement|मूल शर्तें|அசல் ஒப்பந்தம்
version|Last updated {date}|आखिरी बदलाव {date}|கடைசியாக மாற்றியது {date}
saved|Saved|सहेजा गया|சேமிக்கப்பட்டது
unavailable|The shared record is unavailable. Please try again.|साझा रिकॉर्ड नहीं खुल रहा है। फिर से कोशिश करें।|பகிர்ந்த பதிவு கிடைக்கவில்லை. மீண்டும் முயற்சி செய்யுங்கள்.
retry|Try again|फिर कोशिश करें|மீண்டும் முயற்சி செய்யுங்கள்
conflict|The record changed on another device. Review the newest version and try again.|रिकॉर्ड दूसरे डिवाइस पर बदल गया। नया रिकॉर्ड देखकर फिर कोशिश करें।|வேறொரு சாதனத்தில் பதிவு மாறிவிட்டது. புதிய பதிவைப் பார்த்து மீண்டும் முயற்சி செய்யுங்கள்.
invalid|Check the answer and try again.|जवाब जाँचकर फिर कोशिश करें।|பதிலைச் சரிபார்த்து மீண்டும் முயற்சி செய்யுங்கள்.
forbidden|This demo link cannot open that record.|यह डेमो लिंक उस रिकॉर्ड को नहीं खोल सकता।|இந்த மாதிரி இணைப்பில் அந்தப் பதிவைத் திறக்க முடியாது.
notFound|This demo link was not found.|यह डेमो लिंक नहीं मिला।|இந்த மாதிரி இணைப்பு கிடைக்கவில்லை.
voiceFailed|Could not transcribe this recording. Try again or type your answer.|रिकॉर्डिंग को लिखा नहीं जा सका। फिर कोशिश करें या जवाब लिखें।|ஒலிப்பதிவை எழுத்தாக்க முடியவில்லை. மீண்டும் முயலுங்கள் அல்லது பதிலைத் தட்டச்சு செய்யுங்கள்.
rate|Too many attempts. Wait a minute or type your answer.|बहुत कोशिशें हुईं। एक मिनट रुकें या जवाब लिखें।|அதிக முயற்சிகள் நடந்தன. ஒரு நிமிடம் காத்திருக்கவும் அல்லது தட்டச்சு செய்யுங்கள்.
emptyShare|Choose at least one entry to share.|साझा करने के लिए कम-से-कम एक रिकॉर्ड चुनें।|பகிர குறைந்தது ஒரு பதிவைத் தேர்வு செய்யுங்கள்.
loading|Opening your demo record…|आपका डेमो रिकॉर्ड खुल रहा है…|உங்கள் மாதிரிப் பதிவு திறக்கிறது…
erase|Clear answer|जवाब मिटाएँ|பதிலை அழிக்கவும்
edit|Edit|बदलें|திருத்துங்கள்
finished|You’ve reached the end.|आप आखिरी रिकॉर्ड पर हैं।|கடைசிப் பதிவுக்கு வந்துவிட்டீர்கள்.
replayPrompt|Say next, repeat, correct, or stop.|बोलें, अगला, फिर सुनें, सुधारें या रोकें।|அடுத்து, மீண்டும், திருத்து அல்லது நிறுத்து என்று சொல்லுங்கள்.
menuRead|You can say record a job, report pay, describe a problem, hear my record, or ask for help.|कहें, काम दर्ज करें, मिला वेतन दर्ज करें, समस्या बताएँ, मेरा रिकॉर्ड सुनें, या मदद माँगें।|வேலையைப் பதிவு செய், ஊதியத்தைத் தெரிவி, சிக்கலைச் சொல், பதிவைக் கேள் அல்லது உதவி கேள் என்று சொல்லுங்கள்.
keepDraft|Continue draft|अधूरा रिकॉर्ड जारी रखें|வரைவைத் தொடருங்கள்
voiceOn|Voice is on|आवाज़ चालू है|குரல் இயக்கத்தில் உள்ளது
ready|Ready to listen|सुनने के लिए तैयार|கேட்கத் தயார்
dayHeard|I heard {day}.|मैंने {day} सुना।|{day} என்று கேட்டேன்.
retainHelp|A recording has its own sharing choice.|रिकॉर्डिंग साझा करने का विकल्प अलग है।|ஒலிப்பதிவைப் பகிர்வதற்குத் தனி தேர்வு உள்ளது.
`.trim().split('\n');

const microphoneLabels = {
  en: ['Microphone level', 'No sound detected yet. Check your microphone or speak closer.'],
  hi: ['माइक्रोफ़ोन का स्तर', 'अभी कोई आवाज़ नहीं मिली। माइक्रोफ़ोन जाँचें या पास से बोलें।'],
  ta: ['மைக்ரோஃபோன் ஒலி அளவு', 'இன்னும் ஒலி கேட்கவில்லை. மைக்ரோஃபோனைச் சரிபார்க்கவும் அல்லது அருகில் பேசவும்.'],
  bn: ['মাইক্রোফোনের শব্দের মাত্রা', 'এখনো কোনো শব্দ ধরা পড়েনি। মাইক্রোফোন পরীক্ষা করুন বা কাছে এসে বলুন।'],
  or: ['ମାଇକ୍ରୋଫୋନ୍ ଧ୍ୱନି ସ୍ତର', 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଶବ୍ଦ ମିଳିନାହିଁ। ମାଇକ୍ରୋଫୋନ୍ ଯାଞ୍ଚ କରନ୍ତୁ କିମ୍ବା ପାଖକୁ ଆସି କୁହନ୍ତୁ।'],
  te: ['మైక్రోఫోన్ శబ్ద స్థాయి', 'ఇంకా శబ్దం వినిపించలేదు. మైక్రోఫోన్‌ను తనిఖీ చేయండి లేదా దగ్గరగా మాట్లాడండి.'],
  kn: ['ಮೈಕ್ರೊಫೋನ್ ಧ್ವನಿ ಮಟ್ಟ', 'ಇನ್ನೂ ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಿಲ್ಲ. ಮೈಕ್ರೊಫೋನ್ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಹತ್ತಿರದಿಂದ ಮಾತನಾಡಿ.'],
  mr: ['मायक्रोफोनचा आवाज स्तर', 'अजून आवाज ऐकू आला नाही. मायक्रोफोन तपासा किंवा जवळून बोला.'],
  ml: ['മൈക്രോഫോൺ ശബ്ദനില', 'ഇതുവരെ ശബ്ദം കേട്ടില്ല. മൈക്രോഫോൺ പരിശോധിക്കുക അല്ലെങ്കിൽ അടുത്തുനിന്ന് സംസാരിക്കുക.']
};

const dictionaries = { en: {}, hi: {}, ta: {}, ...extra };
for (const row of rows) {
  const [key, en, hi, ta] = row.split('|');
  Object.assign(dictionaries.en, { [key]: en });
  Object.assign(dictionaries.hi, { [key]: hi });
  Object.assign(dictionaries.ta, { [key]: ta });
}
for (const [code, [micLevel, micQuiet]] of Object.entries(microphoneLabels)) {
  Object.assign(dictionaries[code], { micLevel, micQuiet });
}

export function t(key, code = 'en', values = {}) {
  const template = dictionaries[code]?.[key] ?? dictionaries.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

export function localeCoverage() {
  return Object.fromEntries(Object.keys(languages).map(code => [code, Object.keys(dictionaries.en).filter(key => !dictionaries[code]?.[key])]));
}
