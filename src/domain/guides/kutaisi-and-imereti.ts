import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "kutaisi-and-imereti",
  title: "Kutaisi in 3 days: Gelati, caves, canyons and Katskhi",
  summary:
    "Three days around Kutaisi from the airport: when Gelati is open, Prometheus Cave or Sataplia, Martvili or Okatse canyon, Tskaltubo and the Katskhi pillar.",
  places: ["kutaisi", "tqibuli", "martvili", "tskaltubo", "chiatura"],
  intro: [
    "Many low-cost flights to Georgia land at Kutaisi, and many passengers get straight on a coach. Three days here are worth having: two monasteries, a large show cave, a river canyon, a faded Soviet spa town and a church on top of a rock, all within two hours of one base.",
    "Set your dates by Gelati. While its main church is being repaired, the monastery opens to visitors only on Saturdays, Sundays and religious holidays. Put the first day below on a weekend and move the other two around it.",
    "Sleep in Kutaisi every night. The monasteries, Tskaltubo and Prometheus Cave are easy by minibus. For the canyon and cave on one day you need a car, a driver or a group tour.",
  ],
  days: [
    {
      title: "Kutaisi, Bagrati, Gelati and Motsameta",
      text: [
        "Go to Gelati first. The minibus leaves from behind the Meskhishvili Theatre, near the Colchis Fountain, at 7:30, 11:00, 14:00, 16:00 and 18:00, and takes about 20 minutes. The 7:30 arrives before the gates open at 9:00. Check that the van goes all the way to the monastery. From Gelati it is a walk of 4 to 5 km, mostly downhill, to Motsameta.",
        "Know what you will see. The main church stands inside scaffolding under a temporary cover, and it can be locked even on open days. Keep Bagrati and the centre of Kutaisi for the afternoon.",
      ],
      stops: [
        {
          name: "Gelati Monastery",
          text: "A World Heritage Site known for its mosaic and wall paintings. Open 9:00 to 18:00 on Saturdays, Sundays and religious holidays only.",
        },
        {
          name: "Motsameta Monastery",
          text: "A small monastery on a rock above a river gorge, about 5 km from Gelati. Open daily and not affected by the repairs, though it may close for a wedding.",
        },
        {
          name: "Bagrati Cathedral",
          text: "Kutaisi's cathedral, largely rebuilt. The extent of that work is why it was taken out of the World Heritage listing it shared with Gelati in 2017.",
        },
      ],
      drives: [{ from: "Kutaisi", to: "Gelati", km: 11, minutes: 20 }],
      sleep: "Kutaisi",
      refs: ["wl-gelati", "unesco-2026", "unesco-soc", "unesco-bagrati"],
    },
    {
      title: "Martvili canyon, Prometheus Cave and Tskaltubo",
      text: [
        "With a car or driver, start at Martvili when it opens at 10:00, then turn back towards Kutaisi for the cave, and finish in Tskaltubo. Two big sights and lunch fill the day. Do not add a third canyon.",
        "By minibus, drop Martvili. A van to Tskaltubo and another to Prometheus Cave take about 45 minutes and cost little over 3 GEL together. Martvili by van and taxi is about two and a half hours each way.",
      ],
      stops: [
        {
          name: "Martvili canyon",
          text: "A path of about 700 m through the canyon, with a short boat ride as an extra. No boats in rain or high water, or for children under 1 m tall.",
        },
        {
          name: "Prometheus Cave",
          text: "About 1.4 km of lit path through a much longer cave, with a guide. The underground boat is a separate ticket and stops when the water is too high.",
        },
        {
          name: "Tskaltubo",
          text: "A Soviet spa town with rows of empty sanatoriums. Some are fenced off for repair or safety, and Medea has been closed since summer 2026. Respect barriers and people's privacy.",
        },
      ],
      drives: [
        { from: "Kutaisi", to: "Martvili canyon", km: 50, minutes: 60 },
        { from: "Prometheus Cave", to: "Kutaisi", km: 20, minutes: 30 },
      ],
      sleep: "Kutaisi",
      refs: ["wl-caves", "wl-daytrips", "np-martvili", "apa-martvili"],
    },
    {
      title: "The Katskhi pillar and Chiatura",
      text: [
        "The pillar is on the way to Chiatura, about 5 km short of the town and nearly two hours from Kutaisi. Minibuses leave the central bus station roughly every hour from 9:00. Ask the driver to put you down at the turn-off, and wave down a later van to go on. Afternoon vans straight back to Kutaisi are few, so ask about the return as soon as you reach Chiatura.",
        "In Chiatura itself, one cable car line was restored in late 2024 and another is being worked on. If you fly out this evening, go by car or stay near the city instead: Sataplia is only 10 km away.",
      ],
      stops: [
        {
          name: "Katskhi pillar",
          text: "A limestone column about 40 m high with a tiny church on top, a modern rebuilding of a medieval ruin. Visitors can no longer climb it. You see it from below, beside a newer church.",
        },
        {
          name: "Chiatura",
          text: "The town at the end of the road, with one restored cable car line, Sashevardno. Allow about two hours to get back to Kutaisi.",
        },
      ],
      drives: [{ from: "Kutaisi", to: "Chiatura", km: 75, minutes: 120 }],
      refs: ["wl-daytrips", "wl-caves", "wiki-katskhi"],
    },
  ],
  season: {
    best: [4, 5, 6, 7, 8, 9, 10],
    closed: [],
    text: "The route works all year, but April to October is the canyons' active season and gives you the boats and the longest opening hours. Rain matters more than the month: it stops the boats at Martvili and Prometheus, shuts the glass platform at Sataplia and can close the walkway at Okatse. In autumn and winter the caves close at 17:00. In winter Okatse is the sight most likely to be shut, so group tours go to Sataplia instead.",
    refs: [
      "apa-martvili",
      "apa-okatse",
      "wl-caves",
      "np-prometheus",
      "np-sataplia",
    ],
  },
  transport: [
    {
      mode: "minibus",
      text: "From the airport, 23 km from the centre, a shuttle bus runs day and night at every odd hour for 5 GEL, by card only, and takes about 40 minutes. Going back it keeps the same hours, except that the morning bus leaves the city at 8:00, not 9:00. In town, minibus 30 to Tskaltubo leaves the Red Bridge every 20 minutes from 7:15 to 19:00.",
      refs: ["wl-airport", "wl-daytrips"],
    },
    {
      mode: "train",
      text: "The airport has its own station 2.5 km away, with free shuttle buses timed to the trains. It is a good way on to Tbilisi or Batumi afterwards. From April to November a slow local train also goes to Chiatura, leaving Kutaisi at 5:50.",
      refs: ["wl-airport", "wl-daytrips"],
    },
    {
      mode: "driver",
      text: "The simplest way to join a canyon and a cave in one day. Group tours from Kutaisi cost about 80 GEL a person in 2026, without the entrance tickets. For the city itself, order cars through the Bolt app and ignore offers in the arrivals hall.",
      refs: ["wl-caves", "wl-airport"],
    },
    {
      mode: "car",
      text: "Distances are short: 10 km to Sataplia, 20 km to Prometheus Cave, 50 km to either canyon and 75 km to Chiatura. Car hire desks are at the airport. The road into the city is poorly lit, so think twice about collecting a car in the middle of the night.",
      refs: ["wl-caves", "wl-daytrips", "wl-airport"],
    },
  ],
  costs: [
    {
      what: "Airport shuttle bus to Kutaisi",
      price: "5 GEL",
      refs: ["wl-airport"],
    },
    {
      what: "Bolt taxi, airport to Kutaisi",
      price: "25 to 30 GEL",
      refs: ["wl-airport"],
    },
    {
      what: "Minibus, Kutaisi to Gelati",
      price: "4 GEL",
      refs: ["wl-gelati"],
    },
    {
      what: "Prometheus Cave, adult visitor; boat extra",
      price: "40 GEL; boat 30 GEL",
      refs: ["apa-prometheus", "wl-caves"],
    },
    {
      what: "Martvili canyon, adult visitor; boat extra",
      price: "40 GEL; boat 20 GEL",
      refs: ["wl-caves"],
    },
    {
      what: "Okatse canyon, adult visitor",
      price: "30 GEL",
      refs: ["wl-caves"],
    },
    {
      what: "Sataplia, adult visitor",
      price: "30 GEL",
      refs: ["wl-caves"],
    },
    {
      what: "Minibus, Kutaisi to Chiatura",
      price: "about 12 GEL",
      refs: ["wl-daytrips"],
    },
  ],
  tips: [
    {
      text: "Avoid Monday for Prometheus Cave, or ring first. The park agency's main pages say it opens every day, but another of its pages still says it is closed on Mondays.",
      refs: ["np-prometheus", "apa-prometheus", "np-prometheus-guide"],
    },
    {
      text: "Look for closure notices a day or two before you go. In December 2025 the agency shut Prometheus, Sataplia and Navenakhevi caves together for technical work.",
      refs: ["apa-news"],
    },
    {
      text: "Dress for the monasteries. Women should cover head, shoulders and knees, and men should wear long trousers. There are scarves and skirts to borrow at the entrances to Gelati and Motsameta.",
      refs: ["wl-gelati"],
    },
    {
      text: "Arrange your return from Gelati before you go. The Bolt app will take you there but does not find cars in the village, and the last minibus back is listed at 16:30. From Motsameta it is just under 2 km out to the main road to wave one down. Keep off the railway line, which freight trains still use.",
      refs: ["wl-gelati"],
    },
    {
      text: "With small children, check heights and ages. The Martvili boat needs 1 m. Okatse turns away the youngest: the agency says visitors must be over six, and a 2026 guide gives a minimum height of 1.2 m.",
      refs: ["np-martvili", "apa-okatse", "wl-caves"],
    },
  ],
  questions: [
    {
      q: "Is Gelati Monastery open during the restoration?",
      a: "Partly. As of November 2026 it opens on Saturdays, Sundays and religious holidays. The main church has been under a full temporary cover since September 2025 and may be locked. Georgia's November 2026 report to UNESCO gives no date for the permanent roof, and mosaic work is not due to start until September 2027, so expect scaffolding for a good while yet.",
      refs: ["wl-gelati", "unesco-2026"],
    },
    {
      q: "Prometheus Cave or Sataplia?",
      a: "Prometheus for the cave itself: it is part of an 11 km system, with a 1.4 km path and a boat. Sataplia is nearer, and mixes caves with dinosaur footprints, forest paths and a glass viewing platform that shuts in rain. With children, or half a day, Sataplia is the easier choice.",
      refs: ["wl-caves", "apa-sataplia"],
    },
    {
      q: "Martvili or Okatse canyon?",
      a: "Martvili is a short, easy walk with a boat ride. Okatse is a longer outing of two to three hours, with a 780 m walkway hung from the cliff, so it is not for anyone uneasy with heights. Both are about an hour from Kutaisi by car. The Okatse walkway closes in rain and snow. Martvili's boats stop then too, but its path is the better bet.",
      refs: ["wl-caves", "apa-okatse", "apa-martvili"],
    },
    {
      q: "Are the caves and canyons closed on any day of the week?",
      a: "The agency lists Sataplia, Martvili and Okatse as open daily from 10:00. Prometheus is listed as daily too, though an older page says it is closed on Mondays. Closing time is 17:00 or 18:00 at the caves, depending on the season, and 17:00 at Okatse. Heavy rain closes parts of all of them.",
      refs: [
        "np-prometheus",
        "np-prometheus-guide",
        "np-sataplia",
        "np-martvili",
        "apa-okatse",
        "wl-caves",
      ],
    },
    {
      q: "What if my flight lands in the middle of the night?",
      a: "The shuttle bus to Kutaisi runs all night, but only every two hours, and Bolt works round the clock. Book the room for the night you land, not the next one, and tell the hotel when you will arrive. Coaches to Tbilisi leave 30 to 45 minutes after flights land, if you would rather go straight on.",
      refs: ["wl-airport"],
    },
    {
      q: "Can you do this without a car?",
      a: "Mostly. Gelati, Motsameta, Tskaltubo, Prometheus Cave and Chiatura all have minibuses. The canyons are the hard part: Martvili needs a taxi for the last stretch, and Okatse needs two vans and a 2 km walk. For those, a day tour or a driver shared between a few people saves hours.",
      refs: ["wl-gelati", "wl-caves", "wl-daytrips"],
    },
  ],
  sources: [
    {
      id: "wl-gelati",
      title: "Wander-Lush: Gelati and Motsameta (updated November 2026)",
      url: "https://wander-lush.org/gelati-monastery-motsameta/",
    },
    {
      id: "unesco-2026",
      title: "UNESCO: State of conservation report, Gelati Monastery, Nov 2026",
      url: "https://whc.unesco.org/document/228404",
    },
    {
      id: "unesco-soc",
      title: "UNESCO: state of conservation, Gelati Monastery, 2023",
      url: "https://whc.unesco.org/en/soc/4366",
    },
    {
      id: "unesco-bagrati",
      title: "UNESCO: Bagrati Cathedral and Gelati Monastery, 2017",
      url: "https://whc.unesco.org/en/soc/3517",
    },
    {
      id: "wl-caves",
      title: "Wander-Lush: Kutaisi caves and canyons (updated April 2026)",
      url: "https://wander-lush.org/kutaisi-caves-canyons-day-trip/",
    },
    {
      id: "wl-daytrips",
      title: "Wander-Lush: day trips from Kutaisi (updated November 2026)",
      url: "https://wander-lush.org/best-day-trips-from-kutaisi-georgia/",
    },
    {
      id: "wiki-katskhi",
      title: "Wikipedia: Katskhi Pillar",
      url: "https://en.wikipedia.org/wiki/Katskhi_Pillar",
    },
    {
      id: "wl-airport",
      title: "Wander-Lush: Kutaisi Airport to the city (updated November 2026)",
      url: "https://wander-lush.org/kutaisi-airport-to-city/",
    },
    {
      id: "np-prometheus",
      title: "National Parks of Georgia: Prometheus Cave",
      url: "https://www.nationalparks.ge/en/site/prometheuscave",
    },
    {
      id: "np-prometheus-guide",
      title: "National Parks of Georgia: Prometheus Cave guide service",
      url: "https://nationalparks.ge/en/site/prometheuscave/guide",
    },
    {
      id: "np-sataplia",
      title: "National Parks of Georgia: Sataplia",
      url: "https://www.nationalparks.ge/en/site/sataplia",
    },
    {
      id: "np-martvili",
      title: "National Parks of Georgia: Martvili Canyon",
      url: "https://nationalparks.ge/en/site/martvilicanyon",
    },
    {
      id: "apa-prometheus",
      title: "Agency of Protected Areas: Prometheus Cave, hours and tickets",
      url: "https://apa.gov.ge/en/eco-tourism/servisebi-da-tarifebi/Prometheuscave",
    },
    {
      id: "apa-sataplia",
      title: "Agency of Protected Areas: Sataplia, hours and tickets",
      url: "https://apa.gov.ge/en/eco-tourism/servisebi-da-tarifebi/sataflia",
    },
    {
      id: "apa-martvili",
      title: "Agency of Protected Areas: Martvili Canyon, hours and tickets",
      url: "https://apa.gov.ge/en/eco-tourism/servisebi-da-tarifebi/martvilis-kanioni",
    },
    {
      id: "apa-okatse",
      title: "Agency of Protected Areas: Okatse Canyon, hours and tickets",
      url: "https://apa.gov.ge/en/eco-tourism/servisebi-da-tarifebi/CanyonofOkatse",
    },
    {
      id: "apa-news",
      title: "Agency of Protected Areas: news, December 2025",
      url: "https://apa.gov.ge/en/media/News/0/15",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Three days around Kutaisi from the airport: Gelati at the weekend, Martvili canyon, Prometheus Cave, Tskaltubo and the Katskhi pillar.",
};
