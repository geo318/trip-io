import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "tusheti",
  title: "Tusheti in 4 days: Omalo, Dartlo and the Abano Pass",
  summary:
    "Four days in Tusheti: over the Abano Pass by 4x4 to Omalo, walks to Diklo and Dartlo, 2026 jeep prices, and why the road is only open in summer.",
  places: ["tbilisi", "akhmeta", "tusheti"],
  intro: [
    "Tusheti is a mountain region in the north-east of Georgia, on the Russian border. One road goes in. It climbs over the Abano Pass at 2,950 m, is mostly unsealed, and is open for four to five months a year.",
    "The road takes most of a day in each direction, so four days gives you two full days there. This route keeps one base in Omalo, with a walk towards Diklo on one day and a trip to Dartlo on the other.",
    "Two things decide the trip: the date, because snow sets the season, and the driver, because this is no road to learn mountain driving on.",
  ],
  days: [
    {
      title: "Tbilisi to Omalo over the Abano Pass",
      text: [
        "Allow the whole day. Tbilisi to Kvemo Alvani takes 2 to 2.5 hours over the Gombori Pass. From there to Omalo, reports range from three and a half to six hours, depending on the vehicle, the weather and the road works.",
        "If you are sharing a jeep, be in Kvemo Alvani by late morning. Drivers wait at the junction and tend to leave between about noon and 3 pm, when the minibuses have come in. Take out cash before you leave: Alvani has the last cash machine.",
      ],
      stops: [
        {
          name: "Kvemo Alvani",
          text: "The last town on the plain, where you change from a minibus or taxi to a 4x4. Buy what you need here, as there are no pharmacies or banks further on.",
        },
        {
          name: "Abano Pass",
          text: "The high point of the drive at 2,950 m. The track is narrow, with steep drops beside it, and cars seldom go faster than 30 km/h.",
        },
        {
          name: "Omalo",
          text: "The main village, in two parts. Lower Omalo has the park visitor centre. Upper Omalo is 15 to 20 minutes' walk uphill. Above it stands Keselo, a 13th-century fortress with five rebuilt towers.",
        },
      ],
      drives: [
        { from: "Tbilisi", to: "Kvemo Alvani", km: 113, minutes: 150 },
        { from: "Kvemo Alvani", to: "Omalo", km: 77, minutes: 300 },
      ],
      sleep: "Omalo",
      refs: [
        "rfd-transport",
        "wl-tusheti",
        "ct-tusheti",
        "madloba-tusheti",
        "np-tusheti",
        "bwsp-tusheti",
        "ct-diklo",
        "1tv-works",
        "wiki-keselo",
      ],
    },
    {
      title: "On foot to Shenako and, with a permit, Old Diklo",
      text: [
        "From Lower Omalo the walk to Old Diklo follows the jeep track through Shenako. It is about 11 km one way with some 660 m of climbing, and takes around four hours. Walking back as well makes it a full day.",
        "Old Diklo and Lower Diklo are beside the border and have needed a permit since 2022. Ask at the visitor centre in Lower Omalo before you set out, and carry your passport. Without a permit, turn back at Shenako. To halve the walk, have a jeep meet you in Diklo, about 200 GEL per car, and agree the time the evening before.",
      ],
      stops: [
        {
          name: "Shenako",
          text: "A village of traditional Tushetian houses, on the way to Diklo. Shepherds' dogs near here can be aggressive, so give flocks plenty of room.",
        },
        {
          name: "Diklo",
          text: "A small village close to the Russian border, where border officers have stopped visitors without a permit. There is a shrine here that women are asked not to approach.",
        },
        {
          name: "Old Diklo",
          text: "The ruins of a fortress, 2.3 km by footpath beyond the village, and the turning point of the walk. Go only with a permit.",
        },
      ],
      drives: [],
      sleep: "Omalo",
      refs: ["ct-diklo", "ct-tusheti", "wl-tusheti", "madloba-diklo"],
    },
    {
      title: "Dartlo, Kvavlo and Dano",
      text: [
        "Dartlo is about 15 km from Omalo, an hour by jeep on a rough road along a steep ridge. From the village a marked loop climbs to Kvavlo and comes back by Dano. It is 7 km and takes about four hours. The path is exposed to the sun, so avoid the middle of the day if you can.",
        "Come back to Omalo for the night, since most jeeps to the plain leave from there. If your own driver can collect you, a night in Dartlo works too, but it adds an hour to the last day.",
      ],
      stops: [
        {
          name: "Dartlo",
          text: "Stone houses and towers restored in a project launched in 2012, a rebuilt village court and the ruins of a 19th-century church, which women are asked not to approach.",
        },
        {
          name: "Kvavlo",
          text: "A hamlet at 2,150 m above Dartlo, reached only on foot. Men and women each have shrines they must not approach, so watch where you walk.",
        },
        {
          name: "Dano",
          text: "The last village on the loop, with a hillside cemetery and a shrine to keep clear of, before the road back to Dartlo.",
        },
      ],
      drives: [
        { from: "Omalo", to: "Dartlo", km: 15, minutes: 60 },
        { from: "Dartlo", to: "Omalo", km: 15, minutes: 60 },
      ],
      sleep: "Omalo",
      refs: ["wl-dartlo", "rfd-transport"],
    },
    {
      title: "Back over the pass to Tbilisi",
      text: [
        "Leave Omalo by about 8 am if you want the direct minibus from Alvani to Tbilisi, which goes at around 2 pm. The drive down can take up to six hours. If you miss it, take a taxi to Telavi, where minibuses and shared taxis to Tbilisi are more frequent.",
        "Book the jeep out at least a day ahead, through your guesthouse. Do not book a flight for this evening: rain can bring down landslides and shut the road even in July.",
      ],
      stops: [
        {
          name: "Abano Pass",
          text: "The same road in the other direction. Rain, fog and darkness are the conditions to avoid, so let the driver choose the hour.",
        },
        {
          name: "Kvemo Alvani",
          text: "Change here for the minibus to Tbilisi, or for a taxi to Telavi, 35 to 40 minutes away.",
        },
      ],
      drives: [
        { from: "Omalo", to: "Kvemo Alvani", km: 77, minutes: 300 },
        { from: "Kvemo Alvani", to: "Tbilisi", km: 113, minutes: 150 },
      ],
      refs: [
        "rfd-transport",
        "bwsp-tusheti",
        "madloba-tusheti",
        "1tv-restored",
        "1tv-halted",
        "1tv-works",
      ],
    },
  ],
  season: {
    best: [7, 8, 9],
    closed: [11, 12, 1, 2, 3, 4, 5],
    text: "Snow decides the dates, and they move every year. The road usually opens between late May and mid-June and closes in October. In 2026 late snow held it shut until 20 June, and autumn snow closed it from 4 to 8 October and again from 24 October. July to September is the safe choice. Even in season, storms close the road. In July 2025 heavy rain and landslides shut it for about two days. Nights are cool all summer, so bring warm and waterproof layers.",
    refs: [
      "wl-tusheti",
      "ct-tusheti",
      "rfd-transport",
      "tgg-roads",
      "1tv-restored",
      "1tv-halted",
      "bwsp-tusheti",
    ],
  },
  transport: [
    {
      mode: "driver",
      text: "The sensible way in. Share a 4x4 from Kvemo Alvani, or hire a whole one with a local driver. Your guesthouse can arrange either. Some drivers will collect you in Tbilisi for an extra charge.",
      refs: ["rfd-transport", "ct-tusheti"],
    },
    {
      mode: "minibus",
      text: "Marshrutkas go from Ortachala bus station in Tbilisi to Alvani, with a 9 am departure and two more in the afternoon. Only the first fits with a jeep the same day. No public transport runs from Alvani to Tusheti.",
      refs: ["ct-tusheti", "rfd-transport"],
    },
    {
      mode: "car",
      text: "Only for people with real experience on mountain tracks, in a high-clearance 4x4. Most rental firms forbid this road, so read the contract. Phone signal is patchy, and there is no petrol station in Tusheti.",
      refs: ["rfd-transport", "wl-tusheti", "np-tusheti"],
    },
  ],
  costs: [
    {
      what: "Marshrutka, Tbilisi to Alvani",
      price: "15 GEL",
      refs: ["ct-tusheti"],
    },
    {
      what: "Seat in a shared 4x4, Alvani to Omalo",
      price: "100 to 120 GEL",
      refs: ["ct-tusheti", "rfd-transport"],
    },
    {
      what: "Whole 4x4 with driver, Alvani to Omalo",
      price: "450 to 600 GEL",
      refs: ["ct-tusheti"],
    },
    {
      what: "4x4 from Omalo to Dartlo, per car",
      price: "200 to 250 GEL",
      refs: ["rfd-transport", "ct-tusheti"],
    },
    {
      what: "Guesthouse with breakfast, per person",
      price: "80 to 120 GEL",
      refs: ["wl-tusheti"],
    },
    {
      what: "Lunch or dinner at a guesthouse",
      price: "20 to 30 GEL",
      refs: ["wl-tusheti"],
    },
  ],
  tips: [
    {
      text: "Bring all your money in lari, with some 10 and 20 GEL notes. Tusheti has no banks or cash machines, and guesthouses do not take cards.",
      refs: ["wl-tusheti", "np-tusheti"],
    },
    {
      text: "Keep a spare day after the trip. If rain closes the road you will wait in Omalo, and nobody can tell you for how long.",
      refs: ["wl-tusheti", "1tv-restored"],
    },
    {
      text: "Do not bring pork, including sausage or jerky. Tushetians regard the mountains as pure, and pork is not eaten there.",
      refs: ["wl-tusheti", "np-tusheti"],
    },
    {
      text: "Keep away from shrines, called khati, unless a local person tells you otherwise. Many are closed to women, and they are not always obvious to a visitor.",
      refs: ["wl-tusheti", "wl-dartlo"],
    },
    {
      text: "Pack a power bank and a head torch. Most villages run on solar panels or generators, and guesthouses only let you charge small things such as phones and cameras.",
      refs: ["wl-tusheti", "bwsp-tusheti"],
    },
    {
      text: "Buy travel insurance that covers medical evacuation. Emergency help and medical care in remote parts of Georgia can be limited.",
      refs: ["wl-tusheti", "fcdo-safety"],
    },
  ],
  questions: [
    {
      q: "Is the road to Tusheti dangerous?",
      a: "It is a serious mountain road: narrow, steep and mostly without a sealed surface, with fatal accidents in its record. Go with a local driver who does it regularly, travel in daylight, and wait if it is raining or foggy. Improvement works are due to run through 2027, so expect diggers and rough sections.",
      refs: ["ct-diklo", "madloba-tusheti", "1tv-works"],
    },
    {
      q: "Can I drive to Omalo in a rental car?",
      a: "Usually not. Most rental firms in Georgia exclude the Abano road, and an ordinary car is not up to it. Localrent, for one, bans its cars beyond Kvemo Alvani, tracks them by GPS and does not insure them there. Leave the car on the plain and go on with a local driver.",
      refs: ["rfd-transport", "wl-tusheti", "localrent"],
    },
    {
      q: "How many days do you need in Tusheti?",
      a: "Three nights is the sensible minimum, as each journey takes up a day. That leaves two full days, enough for Diklo and Dartlo. If you want longer hikes, or a margin for bad weather, plan on four or five days there.",
      refs: ["wl-tusheti", "bwsp-tusheti"],
    },
    {
      q: "Do you need a permit for Tusheti?",
      a: "Not to enter the park, and not for most walks. Diklo fortress and Lower Diklo have needed one since 2022, and other paths near the Russian border may too. The border guards issue it. We found no official page on the procedure or how long it takes, so ask your guesthouse before you travel and the visitor centre in Lower Omalo when you arrive. Carry your passport on every walk.",
      refs: ["wl-tusheti", "madloba-diklo", "substack-diklo"],
    },
    {
      q: "Can you visit Tusheti in winter?",
      a: "Not by road. Snow closes the Abano Pass, the only way in for vehicles, from about October until late May or June. Outside those months the region can be reached only by helicopter, so choose another mountain area for a winter trip.",
      refs: ["madloba-tusheti", "ct-tusheti", "1tv-works"],
    },
  ],
  sources: [
    {
      id: "wl-tusheti",
      title: "Wander-Lush: Tusheti travel guide (September 2026)",
      url: "https://wander-lush.org/visit-tusheti-georgia-tips-guide/",
    },
    {
      id: "wl-dartlo",
      title: "Wander-Lush: Visiting Dartlo (July 2024)",
      url: "https://wander-lush.org/dartlo-georgia/",
    },
    {
      id: "rfd-transport",
      title: "Red Fedora Diary: Tbilisi to Tusheti transport (January 2026)",
      url: "https://www.redfedoradiary.com/?p=29832",
    },
    {
      id: "ct-tusheti",
      title: "Caucasus Trekking: Tusheti (2026 prices)",
      url: "https://www.caucasus-trekking.com/regions/tusheti",
    },
    {
      id: "ct-diklo",
      title: "Caucasus Trekking: Omalo to Diklo",
      url: "https://www.caucasus-trekking.com/treks/omalodiklo",
    },
    {
      id: "np-tusheti",
      title: "National Parks of Georgia: Tusheti National Park",
      url: "https://www.nationalparks.ge/en/site/tushetinp",
    },
    {
      id: "madloba-tusheti",
      title: "Madloba: Tusheti road, season and sights (November 2026)",
      url: "https://madloba.info/en/faq/cities-and-regions/tusheti-road-season-and-sights/",
    },
    {
      id: "madloba-diklo",
      title: "Madloba: Diklo and Old Diklo",
      url: "https://madloba.info/en/region-kakheti/architectural-landmarks/diklo-old-diklo/",
    },
    {
      id: "substack-diklo",
      title: "Cael Geier: Pushing deeper into the Caucasus (October 2024)",
      url: "https://caelgeier.substack.com/p/pushing-deeper-into-the-caucasus",
    },
    {
      id: "bwsp-tusheti",
      title: "Big World Small Pockets: Travel guide to Tusheti (2024)",
      url: "https://www.bigworldsmallpockets.com/tusheti-georgia",
    },
    {
      id: "1tv-works",
      title: "1TV: Upgrades to the Tusheti road, 31 July 2026",
      url: "https://1tv.ge/lang/en/news/roads-department-major-upgrades-to-tusheti-access-route-well-underway/",
    },
    {
      id: "1tv-restored",
      title: "1TV: Traffic restored on the Omalo road, 5 July 2025",
      url: "https://1tv.ge/lang/en/news/traffic-restored-on-pshaveli-abano-omalo-road/",
    },
    {
      id: "1tv-halted",
      title: "1TV: Traffic halted on the Omalo road by heavy rain, July 2025",
      url: "https://1tv.ge/lang/en/news/traffic-temporarily-halted-on-pshaveli-abano-omalo-route-due-to-severe-weather-video/",
    },
    {
      id: "tgg-roads",
      title: "The Georgian Guide: Mountain road status (25 December 2026)",
      url: "https://thegeorgianguide.com/plan/road-status/",
    },
    {
      id: "localrent",
      title: "Localrent: Prohibited routes for rental cars in Georgia",
      url: "https://localrent.com/en/journal/georgia/articles/prohibited-routes/",
    },
    {
      id: "wiki-keselo",
      title: "Wikipedia: Keselo",
      url: "https://en.wikipedia.org/wiki/Keselo",
    },
    {
      id: "fcdo-safety",
      title: "UK FCDO: Georgia, safety and security",
      url: "https://www.gov.uk/foreign-travel-advice/georgia/safety-and-security",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Four days in Tusheti in summer from Tbilisi, over the Abano Pass with a 4x4 and driver, based in Omalo, with walks to Diklo and Dartlo",
};
