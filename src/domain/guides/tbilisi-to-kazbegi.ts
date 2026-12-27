import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "tbilisi-to-kazbegi",
  title: "Tbilisi to Kazbegi: 2 days on the Georgian Military Road",
  summary:
    "Tbilisi to Stepantsminda by car, minibus or driver in two days: Ananuri, Gudauri, Gergeti Trinity Church, 2026 fares, and what to do when the pass closes.",
  places: ["tbilisi", "dusheti", "gudauri", "kazbegi"],
  intro: [
    "Stepantsminda, still widely called Kazbegi, is about 150 km north of Tbilisi. The road there passes the fortress at Ananuri and the ski resort of Gudauri, crosses the Jvari Pass and comes down to the town below Gergeti Trinity Church.",
    "It can be done as a day trip, but the drive alone is around three hours each way. With one night in Stepantsminda you can stop on the way up, walk to the church in the morning and be back in Tbilisi before dark.",
    "From late autumn to spring, plan for the pass to close. Snow and avalanche risk can shut the road between Gudauri and Kobi, often for hours and sometimes for days.",
  ],
  days: [
    {
      title: "Tbilisi to Stepantsminda by Ananuri and Gudauri",
      text: [
        "Leave in the morning. Without stops a car needs a little under three hours in summer. With sightseeing, allow six to eight, so that you reach Stepantsminda in daylight.",
        "The road carries heavy lorry traffic, has hairpin bends and narrows in places, and fog is common near the top. If you are in a minibus, expect to see most of the stops below through the window.",
      ],
      stops: [
        {
          name: "Ananuri",
          text: "A walled 17th-century fortress of the dukes of Aragvi, 66 km from Tbilisi and beside the Zhinvali reservoir. Look for the carved facades of the Church of the Assumption, built in 1689.",
        },
        {
          name: "Gudauri",
          text: "The ski resort below the pass. In winter this is where the road is closed, so check that the section ahead to Kobi is open before you carry on.",
        },
        {
          name: "Friendship Monument",
          text: "A round stone and concrete viewpoint from 1983, between Gudauri and the Jvari Pass. Inside is a long tile mural of Georgian and Russian history, and below it the Devil's Valley.",
        },
        {
          name: "Sno",
          text: "A village shortly before Stepantsminda, known for its giant heads carved in stone. Worth a short stop if you have your own transport.",
        },
      ],
      drives: [{ from: "Tbilisi", to: "Stepantsminda", km: 152, minutes: 180 }],
      sleep: "Stepantsminda",
      refs: ["wl-to-kazbegi", "unesco-ananuri", "wiki-monument", "tgg-roads"],
    },
    {
      title: "Gergeti Trinity Church, then back to Tbilisi",
      text: [
        "The church stands at about 2,170 m, above the town. On foot it is 6 to 7 km there and back with roughly 500 m of climbing. Count on 60 to 75 minutes up and about four hours in all, including time at the top. A sealed road also goes to the church, so you can drive or take a taxi.",
        "Start early and you can be back in town for a lunchtime or early afternoon departure. In winter, leave Stepantsminda by 2 pm at the latest to keep the drive in daylight.",
      ],
      stops: [
        {
          name: "Gergeti village",
          text: "Across the river from the town centre, and where the footpath begins. Streets are narrow and parking is scarce, so leave the car in town and walk over the bridge, 20 to 30 minutes to the start of the path.",
        },
        {
          name: "Gergeti Trinity Church",
          text: "Officially open from 9 am to 5 pm. You can still walk around the outside and use the viewpoints when the gate is locked.",
        },
      ],
      drives: [{ from: "Stepantsminda", to: "Tbilisi", km: 152, minutes: 180 }],
      refs: ["wl-gergeti", "ct-gergeti", "wl-to-tbilisi", "wl-to-kazbegi"],
    },
  ],
  season: {
    best: [5, 6, 7, 8, 9, 10],
    closed: [],
    text: "The road is kept open all year, but the pass has a serious avalanche risk. The section from Gudauri to Kobi was closed to all traffic 13 times between January and 23 April 2026, then five more times between 24 November and 18 December. Most closures last hours, but one in December ran for 57, so keep spare days before any flight from November to April. The Gergeti path is likely to have snow or ice from November to February. Go up by taxi then, unless you have proper gear.",
    refs: ["wl-to-kazbegi", "1tv-feb", "1tv-mar", "tgg-roads", "wl-gergeti"],
  },
  transport: [
    {
      mode: "car",
      text: "An ordinary car is fine outside winter, including on the road up to the church. Do not drive this road after dark. Winter tyres are compulsory on it in winter. The legal period is 1 December to 1 March and the fine is 100 GEL plus five licence points, so ask the rental firm what is fitted before you sign.",
      refs: ["wl-to-kazbegi", "wl-gergeti", "1tv-tyres"],
    },
    {
      mode: "minibus",
      text: "Marshrutkas leave Didube bus station in Tbilisi about 11 times a day in summer, from 8 am to 7 pm, and take around three and a half hours. The return runs from 7 am to 6 pm. Vans can go once full, so come 30 to 45 minutes early. Outside June to September the last vans of the day may be cut, so take a morning one. There may be none on New Year's Day, Orthodox Christmas (7 January) or Orthodox Easter Sunday.",
      refs: ["wl-to-kazbegi", "wl-to-tbilisi"],
    },
    {
      mode: "driver",
      text: "A private car with a driver lets you stop at Ananuri and the viewpoints, which a regular minibus does not, although some high-season tourist vans pause at Ananuri for double the fare. The price is per car, so it suits two or more people. Shared taxis from Didube cost less, but where they stop is up to the driver.",
      refs: ["wl-to-kazbegi"],
    },
  ],
  costs: [
    {
      what: "Marshrutka, Tbilisi to Stepantsminda, one way",
      price: "20 GEL, cash",
      refs: ["wl-to-kazbegi", "wl-to-tbilisi"],
    },
    {
      what: "Seat in a shared taxi, one way",
      price: "40 to 60 GEL",
      refs: ["wl-to-kazbegi", "wl-to-tbilisi"],
    },
    {
      what: "Private car with driver, one way, per car",
      price: "from 190 GEL",
      refs: ["wl-to-kazbegi", "wl-to-tbilisi"],
    },
    {
      what: "Taxi to Gergeti church and back, per car",
      price: "50 to 80 GEL",
      refs: ["wl-gergeti", "wl-kazbegi"],
    },
    {
      what: "Gudauri day ski pass for foreigners, 2026/27",
      price: "120 GEL",
      refs: ["sova-ski"],
    },
  ],
  tips: [
    {
      text: "On the day, call the Roads Department on +995 322 313 076 to ask whether Gudauri to Kobi is open. Mleta to Gudauri can be open while the pass above it is shut.",
      refs: ["wl-to-kazbegi", "1tv-mar", "tgg-roads"],
    },
    {
      text: "Dress for the church before you set off. Knees and shoulders should be covered, men cannot go in wearing shorts, and women need a long skirt and something over their hair.",
      refs: ["wl-gergeti"],
    },
    {
      text: "Landslides are regular on the road up to Gergeti church, and the footpath has had washouts. Ask in town which way up is in use before you start.",
      refs: ["wl-gergeti"],
    },
    {
      text: "If you hike beyond the usual paths, take a local guide. The boundary line of South Ossetia is generally unmarked, and the UK government warns that crossing it can lead to arrest. It advises against all but essential travel near the line.",
      refs: ["fcdo-regions", "fcdo-safety"],
    },
    {
      text: "Leave out the Juta valley unless you hear in town that its road is repaired. It collapsed in June 2025, and a year later the last 2.6 km were still closed to cars. At least one rental platform bans its cars from it.",
      refs: ["wl-juta", "localrent"],
    },
    {
      text: "A rule against minibuses on trips of more than 150 km has been postponed to 2027, and this run is just over that. If you travel in 2027, check that the vans are still going before you rely on them.",
      refs: ["wl-to-kazbegi", "wl-to-tbilisi"],
    },
  ],
  questions: [
    {
      q: "Can you visit Kazbegi from Tbilisi in one day?",
      a: "Yes, but the driving takes five to seven hours in total before any stops. An overnight stay leaves time for Ananuri on the way up and for walking to Gergeti church instead of taking a taxi. In winter one day is a poor bet, because you need to start back by about 2 pm.",
      refs: ["wl-to-kazbegi", "wl-to-tbilisi", "wl-gergeti"],
    },
    {
      q: "What happens if the road closes while I am in Stepantsminda?",
      a: "You wait. Most closures are short, though some last one to three days. In the ski season the cable car between Kobi and New Gudauri can be a way over, with a taxi at each end, but it may stop in the same storm. In 2026 it ran in summer only from 18 July to 15 September, and the winter season was due to start on 20 December. It is normally shut in between, so do not count on it in late autumn or spring.",
      refs: ["wl-to-kazbegi", "wl-cable-car"],
    },
    {
      q: "Is the new Kvesheti to Kobi tunnel open?",
      a: "Do not plan around it. The 9 km tunnel was dug by 2024 but is still being fitted out, and the large bridge on the approach road had only its arch finished in November 2026. In late 2025 the ministry gave first 2027 and then 2028 for completion. Until then all traffic uses the pass.",
      refs: ["1tv-tunnel", "bm-tunnel", "caliber-tunnel", "madloba-tunnel"],
    },
    {
      q: "Do I need a 4x4 to drive to Kazbegi?",
      a: "Not outside winter. The main road and the sealed road to Gergeti church can both be driven in an ordinary car. In winter the tyres matter more: they must be winter tyres, and chains may be required depending on the weather.",
      refs: ["wl-to-kazbegi", "wl-gergeti", "madloba-tyres"],
    },
  ],
  sources: [
    {
      id: "wl-to-kazbegi",
      title: "Wander-Lush: Tbilisi to Kazbegi transport guide (September 2026)",
      url: "https://wander-lush.org/tbilisi-to-kazbegi/",
    },
    {
      id: "wl-to-tbilisi",
      title: "Wander-Lush: Kazbegi to Tbilisi (May 2026)",
      url: "https://wander-lush.org/kazbegi-to-tbilisi/",
    },
    {
      id: "wl-cable-car",
      title: "Wander-Lush: Kobi to Gudauri cable car (November 2026)",
      url: "https://wander-lush.org/kobi-gudauri-cable-car/",
    },
    {
      id: "wl-gergeti",
      title: "Wander-Lush: Gergeti Trinity Church hike (March 2026)",
      url: "https://wander-lush.org/kazbegi-to-gergeti-trinity-church-hike-guide/",
    },
    {
      id: "wl-kazbegi",
      title: "Wander-Lush: Visiting Kazbegi (updated September 2026)",
      url: "https://wander-lush.org/visit-kazbegi-georgia-travel-guide-tips/",
    },
    {
      id: "wl-juta",
      title: "Wander-Lush: Juta hike (updated June 2026)",
      url: "https://wander-lush.org/juta-georgia-hike/",
    },
    {
      id: "ct-gergeti",
      title: "Caucasus Trekking: Hike to Gergeti Trinity Church",
      url: "https://www.caucasus-trekking.com/treks/hike-to-gergeti-trinity-church",
    },
    {
      id: "unesco-ananuri",
      title: "UNESCO Tentative List: Ananuri",
      url: "https://whc.unesco.org/en/tentativelists/5222",
    },
    {
      id: "1tv-feb",
      title: "1TV: Roads Department travel alert, 27 February 2026",
      url: "https://1tv.ge/lang/en/news/roads-department-issues-travel-alert-amid-severe-winter-conditions/",
    },
    {
      id: "1tv-mar",
      title: "1TV: All traffic banned on Gudauri-Kobi, 15 March 2026",
      url: "https://1tv.ge/lang/en/news/all-vehicle-traffic-temporarily-banned-on-gudauri-kobi-section/",
    },
    {
      id: "1tv-tunnel",
      title: "1TV: Kvesheti-Kobi tunnel, 23 April 2024",
      url: "https://1tv.ge/lang/en/news/nine-kilometre-long-tunnel-connecting-kvesheti-kobi-opens/",
    },
    {
      id: "bm-tunnel",
      title: "BM.ge: Kvesheti-Kobi highway pushed to 2027, October 2025",
      url: "https://bm.ge/en/news/kvesheti-kobi-highway-completion-pushed-to-2027-as-bridge-construction-faces-weather-delays",
    },
    {
      id: "caliber-tunnel",
      title: "Caliber: Georgia says new highway to open in 2028, December 2025",
      url: "https://caliber.az/en/post/georgia-says-new-highway-to-russia-to-open-in-2028",
    },
    {
      id: "madloba-tunnel",
      title: "Madloba: Kvesheti-Kobi bridge arch completed, 17 November 2026",
      url: "https://madloba.info/en/business-news/transport-logistics/kvesheti-kobi-road-300m-bridge-arch-completed-nov-2026/",
    },
    {
      id: "madloba-tyres",
      title: "Madloba: Winter tyres and chains in Georgia (November 2026)",
      url: "https://madloba.info/en/faq/cars-and-driving/winter-tyres-and-chains-in-georgia/",
    },
    {
      id: "1tv-tyres",
      title: "1TV: Winter tyres required on specific roads, November 2024",
      url: "https://1tv.ge/lang/en/news/vehicles-must-be-equipped-with-winter-tires-on-specific-roads/",
    },
    {
      id: "tgg-roads",
      title: "The Georgian Guide: Mountain road status (25 December 2026)",
      url: "https://thegeorgianguide.com/plan/road-status/",
    },
    {
      id: "wiki-monument",
      title: "Wikipedia: Russia-Georgia Friendship Monument",
      url: "https://en.wikipedia.org/wiki/Russia%E2%80%93Georgia_Friendship_Monument",
    },
    {
      id: "localrent",
      title: "Localrent: Prohibited routes for rental cars in Georgia",
      url: "https://localrent.com/en/journal/georgia/articles/prohibited-routes/",
    },
    {
      id: "sova-ski",
      title: "SOVA: Ski pass prices for 2026/27, 18 November 2026",
      url: "https://sovanews.tv/en/2026/11/18/skiing-in-georgia-set-to-become-more-expensive/",
    },
    {
      id: "fcdo-regions",
      title: "UK FCDO: Georgia, regional risks",
      url: "https://www.gov.uk/foreign-travel-advice/georgia/regional-risks",
    },
    {
      id: "fcdo-safety",
      title: "UK FCDO: Georgia, safety and security",
      url: "https://www.gov.uk/foreign-travel-advice/georgia/safety-and-security",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Two days from Tbilisi to Kazbegi and back, stopping at Ananuri and Gudauri, with a night in Stepantsminda and a walk to Gergeti Trinity Church",
};
