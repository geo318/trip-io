import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "borjomi-and-vardzia",
  title: "Borjomi, Rabati castle and Vardzia in 3 days",
  summary:
    "Three days from Tbilisi to Borjomi, Vardzia and Rabati castle: drive times, what is closed at the caves, the reopened Bakuriani train and the way back.",
  places: ["tbilisi", "gori", "borjomi", "vardzia", "akhaltsikhe"],
  intro: [
    "Vardzia is a monastery and town cut into a cliff in the south of Georgia, four to five hours from Tbilisi. Tours do it in one day of about 12 hours. Three days let you sleep in Borjomi and Akhaltsikhe and see the caves without watching the clock.",
    "Two things changed in 2026. After rockfalls, part of Vardzia closed and the visitor route became shorter; when we checked, we found no date for the full route to reopen. And the narrow-gauge train from Borjomi to Bakuriani, known as the Kukushka, started again on 25 December after six years.",
    "The main roads on this route are sealed, and an ordinary car is enough. You can also do it by minibus, but the connections to Vardzia are thin outside summer.",
  ],
  days: [
    {
      title: "Tbilisi to Uplistsikhe and Borjomi",
      text: [
        "Leave Tbilisi in the morning and stop first at Uplistsikhe, a much older rock-cut town about 80 km west of the city and 10 to 15 km from Gori. It takes a little over 90 minutes to reach and about an hour and a half to see.",
        "Then go on to Borjomi. Direct from Tbilisi it is 160 km, two to three hours, and the stop at Uplistsikhe comes on top of that. The park and the warm pools stay open until 20:00, so there is time for them after you arrive.",
      ],
      stops: [
        {
          name: "Uplistsikhe",
          text: "A town cut into bare rock, with a history that goes back to the late Bronze Age. There is little shade and often a strong wind. The rock can be slippery, so wear proper shoes.",
        },
        {
          name: "Borjomi Central Park",
          text: "The old spa park. You can fill a bottle for free at the warm Ekaterina's Spring. Entry is 5 GEL, or free between 6:00 and 9:00.",
        },
        {
          name: "Sulphur pools",
          text: "Pools of water at 30 to 32 °C, reached on foot through the park. Allow about two hours there and back, and more if you swim. The ticket is separate.",
        },
      ],
      drives: [{ from: "Tbilisi", to: "Borjomi", km: 160, minutes: 150 }],
      sleep: "Borjomi",
      refs: ["uplistsikhe", "uplistsikhe-gnta", "to-borjomi", "borjomi"],
    },
    {
      title: "Vardzia and Khertvisi, then Rabati castle",
      text: [
        "Go to the farthest point first. Vardzia is 100 km from Borjomi, about two hours, and the ticket office opens at 10:00. Two to three hours is the usual visit, though the shorter route may take less. Khertvisi stands above the same road.",
        "From Vardzia it is 60 km to Akhaltsikhe, up to an hour and a half. In summer you reach Rabati castle in the late afternoon, when the light is good. It closed at 18:00 in summer 2026. In winter leave the castle for the next morning.",
      ],
      stops: [
        {
          name: "Vardzia",
          text: "Hundreds of rooms on 13 levels, made mostly in the 12th and 13th centuries. An earthquake in 1283 tore away much of the cliff. The Church of the Dormition is near the end of the present route, and you walk back the way you came.",
        },
        {
          name: "Khertvisi fortress",
          text: "A medieval fortress above the Vardzia road, 16 km before the caves. The ticket is 10 GEL and there is little inside, so a look from the road may be enough.",
        },
        {
          name: "Rabati castle, Akhaltsikhe",
          text: "A fortress rebuilt in 2011 and 2012, with a mosque from about 1752 inside the walls. The lower part is free. The ticketed upper part takes 1 to 1.5 hours, and longer with the museum.",
        },
      ],
      drives: [
        { from: "Borjomi", to: "Vardzia", km: 100, minutes: 120 },
        { from: "Vardzia", to: "Akhaltsikhe", km: 60, minutes: 90 },
      ],
      sleep: "Akhaltsikhe",
      refs: ["vardzia", "vardzia-history", "vardzia-transport", "rabati"],
    },
    {
      title: "Back to Tbilisi, or the Kukushka first",
      text: [
        "The simple return is the same road: 200 km from Akhaltsikhe to Tbilisi, three to four hours. See the castle first if you missed it: in summer it opens at 9:00. Its museum is closed on Mondays.",
        "The other choice is the Kukushka. Borjomi is 50 km back along the road, so there is no time for the castle that morning. The train leaves at 11:00, reaches Bakuriani at 13:36, starts back at 14:30 and is in Borjomi at 17:06. After that you still have 160 km to Tbilisi, so in winter a further night in Borjomi is the calmer plan.",
      ],
      stops: [
        {
          name: "Rabati castle in the morning",
          text: "For anyone who came late the day before. The museum of the region is inside, with its own ticket, and opens at 10:00 from Tuesday to Sunday.",
        },
        {
          name: "Kukushka train (optional)",
          text: "The narrow-gauge line climbs about 880 m in 37 km at roughly 15 km/h. Before 2020 it left from the freight station, not Borjomi Parki. Ask which one it uses now. You get 54 minutes in Bakuriani.",
        },
      ],
      drives: [{ from: "Akhaltsikhe", to: "Tbilisi", km: 200, minutes: 210 }],
      refs: ["rabati", "kukushka", "kukushka-geotrend", "to-borjomi"],
    },
  ],
  season: {
    best: [4, 5, 6, 9, 10],
    closed: [],
    text: "Vardzia is open every day all year, but not for the same hours: 10:00 to 19:00 from May to September, 10:00 to 18:00 in March, April and until mid-November, and 10:00 to 17:00 in winter. July and August are very hot at both cave towns, with little shade. In ice or rain the steps at Vardzia are slippery. The road over Javakheti is a summer plan: on 12 December 2026 the Paravani Pass on it was closed to all vehicles. State museums also shut for Orthodox Easter; in 2026 that was 12 and 13 April.",
    refs: ["vardzia", "uplistsikhe", "roads-december", "holidays"],
  },
  transport: [
    {
      mode: "car",
      text: "The easiest way, and an ordinary car will do. The road by Gori, Borjomi and Akhaltsikhe is sealed all the way to Vardzia. Do not follow a map onto the back road through Apnia, which is unpaved and only for four-wheel drive. Winter tyres are compulsory on the road to Bakuriani from December to March.",
      refs: ["vardzia-transport", "kukushka"],
    },
    {
      mode: "minibus",
      text: "Minibuses leave Didube in Tbilisi for Borjomi every hour from 8:00 to 19:00, and for Akhaltsikhe from 7:00 to 19:00. In summer four a day go from Akhaltsikhe to Vardzia, the first at 10:30. The last one back leaves at 15:00. Sleep in Akhaltsikhe the night before and take the first one.",
      refs: ["to-borjomi", "vardzia-transport"],
    },
    {
      mode: "train",
      text: "Two slow trains a day run from Tbilisi to Borjomi, at 6:35 and 18:45, for 2 GEL. They take more than four hours, against about two and a half by minibus. No passenger train goes on to Akhaltsikhe. The separate Kukushka to Bakuriani runs once a day each way.",
      refs: ["to-borjomi", "rabati", "kukushka"],
    },
    {
      mode: "driver",
      text: "Useful for one part of the route: a taxi from Akhaltsikhe to Vardzia and back, with waiting time, was about 80 to 100 GEL in 2026. Bolt does not work in this area, so arrange it at the bus station or through the place where you sleep.",
      refs: ["vardzia-transport"],
    },
  ],
  costs: [
    { what: "Vardzia, adult", price: "15 GEL", refs: ["vardzia"] },
    {
      what: "Shuttle up to the Vardzia entrance",
      price: "2 GEL",
      refs: ["vardzia"],
    },
    {
      what: "Rabati castle, foreign adult",
      price: "20 GEL",
      refs: ["rabati"],
    },
    {
      what: "Museum inside Rabati castle",
      price: "15 GEL",
      refs: ["rabati"],
    },
    { what: "Borjomi Central Park", price: "5 GEL", refs: ["borjomi"] },
    { what: "Borjomi sulphur pools", price: "15 GEL", refs: ["borjomi"] },
    {
      what: "Kukushka train, foreign adult, one way",
      price: "30 GEL",
      refs: ["kukushka", "kukushka-geotrend"],
    },
    {
      what: "Minibus, Tbilisi to Borjomi or Akhaltsikhe",
      price: "15 GEL",
      refs: ["to-borjomi", "vardzia-transport"],
    },
  ],
  tips: [
    {
      text: "Ask about the route at Vardzia before you pay. In September 2026 the tunnel section was closed after rockfalls and the visit ended soon after the church, with about half the complex out of reach and the same path back. Repairs had been announced, without an end date.",
      refs: ["vardzia", "vardzia-closure"],
    },
    {
      text: "Be at Vardzia at least two hours before it closes. In winter that means by 15:00.",
      refs: ["vardzia"],
    },
    {
      text: "Dress for the church at Vardzia: long trousers for men, a long skirt and covered hair for women. There are scarves at the door, but it is easier to bring your own. Photographs are not allowed inside.",
      refs: ["vardzia"],
    },
    {
      text: "Take cash and water to Vardzia. The ticket office normally accepts cards, but there is no cash machine if it does not, and there is little shade in summer.",
      refs: ["vardzia"],
    },
    {
      text: "Buy Kukushka tickets before you travel, above all around New Year. They are sold on the Georgian Railway website. The page shows the citizens' fare first, and the price changes once you enter a foreign passport.",
      refs: ["kukushka"],
    },
  ],
  questions: [
    {
      q: "Is the Borjomi to Bakuriani train running?",
      a: "Yes, since 25 December 2026, after six years without a service. The published timetable has one train a day each way: 11:00 from Borjomi and 14:30 from Bakuriani, 2 hours 36 minutes per trip. The railway had spoken of four trips a day, and the line has only just reopened, so check the time again when you book.",
      refs: ["kukushka", "kukushka-geotrend", "kukushka-opening"],
    },
    {
      q: "Can you visit Vardzia as a day trip from Tbilisi?",
      a: "You can, but most of the day is road. It is about 225 to 235 km and roughly four hours or more each way, and organised day tours last about 12 hours. Changing minibuses in Akhaltsikhe takes about 5.5 hours one way, with the last one leaving Vardzia at 15:00, so without a car plan at least one night.",
      refs: ["vardzia-transport", "gotrip"],
    },
    {
      q: "Is it better to return through Javakheti?",
      a: "In summer it is a good change: the southern road past Lake Paravani is about 223 km from Vardzia to Tbilisi, some four hours, and has less traffic. To use it, see Rabati before Vardzia. Expect roadworks between kilometres 51 and 58 until 2027. In winter take the Borjomi road, because snow can close the Paravani Pass.",
      refs: [
        "gotrip",
        "vardzia-transport",
        "javakheti-works",
        "roads-december",
      ],
    },
    {
      q: "Should you sleep in Borjomi, Akhaltsikhe or Vardzia?",
      a: "With a car, one night in Borjomi and one in Akhaltsikhe keeps the drives to three hours or less, apart from the last. By minibus, Akhaltsikhe is the useful base, because the vans to Vardzia start there and a direct van from Tbilisi to Vardzia runs only every other day.",
      refs: ["vardzia-transport", "rabati"],
    },
    {
      q: "Is Uplistsikhe worth it if you are going to Vardzia?",
      a: "They are different places. Uplistsikhe is far older, a rock-cut town that takes about an hour and a half. Vardzia is a medieval monastery in a high cliff, and a few monks live there now. If the first day feels long, leave Uplistsikhe out and go straight to Borjomi, or see it on a day trip from Tbilisi.",
      refs: ["uplistsikhe", "uplistsikhe-gnta", "vardzia"],
    },
  ],
  sources: [
    {
      id: "vardzia",
      title: "Wander-Lush: Vardzia visitor's guide (September 2026)",
      url: "https://wander-lush.org/vardzia-cave-monastery-guide/",
    },
    {
      id: "vardzia-history",
      title: "Georgian Encyclopedia: Vardzia museum-reserve",
      url: "https://georgianencyclopedia.ge/en/form_eng/779",
    },
    {
      id: "vardzia-closure",
      title: "Georgia Today: Vardzia section closed after rockfalls",
      url: "https://georgiatoday.ge/vardzia-section-temporarily-closed-after-rockfalls-restoration-works-to-begin/",
    },
    {
      id: "vardzia-transport",
      title: "Wander-Lush: how to get to Vardzia (September 2026)",
      url: "https://wander-lush.org/how-to-get-to-vardzia-georgia/",
    },
    {
      id: "gotrip",
      title: "GoTrip: how to reach Vardzia (November 2024)",
      url: "https://gotrip.ge/blog/en/travel/how-to-reach-vardzia-cave-town-and-monastery/",
    },
    {
      id: "rabati",
      title: "Wander-Lush: Akhaltsikhe (Rabati) castle (June 2026)",
      url: "https://wander-lush.org/rabati-castle-akhaltsikhe/",
    },
    {
      id: "borjomi",
      title: "Wander-Lush: things to do in Borjomi (October 2026)",
      url: "https://wander-lush.org/things-to-do-in-borjomi-georgia/",
    },
    {
      id: "to-borjomi",
      title: "Wander-Lush: Tbilisi to Borjomi (June 2026)",
      url: "https://wander-lush.org/tbilisi-to-borjomi/",
    },
    {
      id: "uplistsikhe",
      title: "Wander-Lush: Uplistsikhe cave town (February 2023)",
      url: "https://wander-lush.org/uplistsikhe-cave-town-guide/",
    },
    {
      id: "uplistsikhe-gnta",
      title: "Georgia Travel (national tourist office): Uplistsikhe",
      url: "https://georgia.travel/en/uplistsikhe-cave-town",
    },
    {
      id: "kukushka",
      title: "Wander-Lush: the Kukushka train (24 December 2026)",
      url: "https://wander-lush.org/kukushka-train-borjomi-bakuriani/",
    },
    {
      id: "kukushka-geotrend",
      title: "Geotrend: Kukushka timetable and fares (24 December 2026)",
      url: "https://georgiaintrend.com/kukushka-train-borjomi-bakuriani/",
    },
    {
      id: "kukushka-opening",
      title: "Georgia Today: the Kukushka opening on 24 December",
      url: "https://georgiatoday.ge/georgian-railway-to-spend-gel-348598-on-kukushka-opening-on-december-24/",
    },
    {
      id: "javakheti-works",
      title: "First Channel: works on the Koda-Tsalka-Ninotsminda road",
      url: "https://1tv.ge/lang/en/news/rehabilitation-works-underway-on-7-8-km-section-of-koda-partskhisi-manglisi-tsalka-ninotsminda-highway/",
    },
    {
      id: "roads-december",
      title: "Sova News: road restrictions in Georgia, 12 December 2026",
      url: "https://sovanews.tv/en/2026/12/12/frost-and-heavy-snowfall-prompt-traffic-restrictions-on-several-roads-in-georgia/amp/",
    },
    {
      id: "holidays",
      title: "Georgia Today: museum-reserves over Easter 2026",
      url: "https://georgiatoday.ge/selected-georgian-museum-reserves-to-remain-open-during-holidays/",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Three days from Tbilisi to Borjomi and Vardzia by car, with Uplistsikhe on the way and Rabati castle in Akhaltsikhe.",
};
