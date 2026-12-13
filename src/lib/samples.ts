export interface Sample {
  id: string;
  emoji: string;
  title: string;
  lang: string;
  request: string;
  reply: string;
}

/** Sample requests written by the team for demos and tests (not real client data). */
export const SAMPLES: Sample[] = [
  {
    id: "bakery",
    emoji: "🧁",
    title: "Bakery website",
    lang: "Hinglish",
    request:
      "Hi bhai, meri bakery ke liye ek modern website banani hai jaldi. Online order bhi lena hai aur menu dikhana hai. Budget 15k ke around hai. Logo humare paas hai.",
    reply:
      "Ok bhai, 20 Dec tak chahiye. Orders WhatsApp pe aayenge, pickup only. Photos main bhej dunga. Aur haan ek blog section bhi daal dena aur Instagram feed bhi.",
  },
  {
    id: "gym",
    emoji: "🏋️",
    title: "Gym app",
    lang: "English",
    request:
      "We need a simple, user-friendly app for our gym ASAP. Members should be able to log in, see workout plans and book slots with trainers. Something like Cult.fit but cheaper. Budget is flexible.",
    reply:
      "Android first, iPhone later. Budget is Rs 1.5 lakh. Members and trainers both log in. Also add push notifications for class reminders and a diet plan section.",
  },
  {
    id: "reel",
    emoji: "🎬",
    title: "Wedding reel",
    lang: "Hinglish",
    request:
      "Bhaiya meri sister ki shaadi ka ek reel edit karna hai, ekdum cinematic aur trendy. Raw footage hum de denge. Background music bhi daal dena. Jitni jaldi ho sake.",
    reply:
      "Reel 60 seconds ka chahiye, 15 Jan tak. 2 rounds of changes chalenge. Aur ek photo slideshow bhi bana dena.",
  },
  {
    id: "hindi",
    emoji: "🪔",
    title: "Sweet shop website",
    lang: "हिंदी",
    request:
      "नमस्ते, मेरी मिठाई की दुकान के लिए एक सुंदर वेबसाइट जल्दी चाहिए। ऑनलाइन ऑर्डर भी लेना है और मेनू दिखाना है। बजट लगभग 20 हज़ार है। लोगो हमारे पास है।",
    reply: "दिवाली से पहले चाहिए। फोटो मैं भेज दूंगा। और एक ब्लॉग भी जोड़ देना।",
  },
];
