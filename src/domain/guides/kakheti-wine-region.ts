import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "kakheti-wine-region",
  title: "Kakheti in 3 days: Georgia's wine region from Tbilisi",
  summary:
    "Three days in Kakheti from Tbilisi: Sighnaghi, Bodbe, Telavi, Tsinandali and Alaverdi, with road times, van fares, harvest dates and David Gareja's limits.",
  places: ["signagi", "telavi"],
  intro: [
    "Kakheti is the wine region east of Tbilisi. Sighnaghi is 1.5 to 2 hours away by car, so a day trip is possible, but Sighnaghi and Telavi are a further 90 minutes apart and most of the wineries and monasteries lie around Telavi. Three days, with a night in each town, covers both without rushing.",
    "There is no passenger train. You can hire a car, book a driver or use the minibuses, called marshrutkas. The vans work well between Tbilisi and each town and badly between the two towns, and that link decides how you plan the middle day.",
  ],
  days: [
    {
      title: "Tbilisi to Sighnaghi and Bodbe",
      text: [
        "By car the drive takes 1.5 to 2 hours without stops, the last 18 km of it on the smaller road up to the town. The marshrutka takes 2 to 2.5 hours from Navtlugi bus terminal, beside Samgori metro station. Six leave each day between 9am and 6pm, so an 11am van still gives you the afternoon.",
        "Go to Bodbe while it is light, then keep the evening for the town. If you want to add David Gareja, this is the day to do it by car, but it is a long detour for a short visit: see the questions below.",
      ],
      stops: [
        {
          name: "Bodbe Monastery",
          text: "A working convent on the edge of Sighnaghi, built where St Nino, who brought Christianity to Georgia, is said to be buried. Pilgrims come all year, so expect it to be busy.",
        },
        {
          name: "St Nino's Spring",
          text: "The spring that belongs to the monastery. Worshippers come to pray and be baptised in water they believe heals. A small church beside it is dedicated to St Nino's parents.",
        },
        {
          name: "Sighnaghi old town and walls",
          text: "A small town of old streets inside its fortifications, with a museum that shows work by the painter Pirosmani. It is easy to see on foot.",
        },
      ],
      drives: [],
      sleep: "Sighnaghi",
      refs: ["transport", "bodbe", "wikivoyage"],
    },
    {
      title: "Sighnaghi to Tsinandali and Telavi",
      text: [
        "Telavi is about 70 km away, roughly 90 minutes by car or taxi. The one direct marshrutka leaves at around 9.30am, takes upwards of two hours and does not run on Sundays. If you miss it, take a Tbilisi van as far as Chalaubani and change there, or pay for a taxi.",
        "Give the afternoon to Tsinandali, then choose one winery that makes wine in qvevri, the clay vessels buried in the ground. Two tastings in a day is plenty, and whoever is driving should skip them.",
      ],
      stops: [
        {
          name: "Tsinandali Estate",
          text: "The house and garden of the poet Alexander Chavchavadze, who built here in 1835 and bottled his first wine in 1841. It is about 10 km from Telavi, and the museum is listed as open daily from 10am to 6pm. Ring first on a Monday or in winter.",
        },
        {
          name: "A qvevri cellar",
          text: "Everything from the press, skins and stalks included, goes into a large clay vessel sunk in the ground and stays there for five to six months. UNESCO listed the method in 2013. Ring ahead: not every winery is set up to receive visitors.",
        },
        {
          name: "Telavi",
          text: "The regional capital and the practical base for wineries and monasteries. See King Erekle II's palace and the old plane tree, said to be about a thousand years old.",
        },
      ],
      drives: [{ from: "Sighnaghi", to: "Telavi", km: 70, minutes: 90 }],
      sleep: "Telavi",
      refs: ["transport", "tsinandali", "qvevri", "wikivoyage"],
    },
    {
      title: "Alaverdi, then over the Gombori Pass to Tbilisi",
      text: [
        "Start with Alaverdi, which is listed as open from 8am to 6pm, and add Ikalto or Shuamta, two other monasteries near Telavi, if you have a car. You will need a taxi or driver for these if you came by van.",
        "Go back to Tbilisi over the Gombori Pass. It is fully paved, has more bends and better views than the main highway, and takes 2 to 2.5 hours against about 3. Marshrutkas usually take the highway. They leave Telavi roughly every hour from 9am to 9pm. After snow, take the highway too: see the tips.",
      ],
      stops: [
        {
          name: "Alaverdi Monastery",
          text: "An 11th-century cathedral about 50 m high, with frescoes from the 15th century. The monastery keeps its own vineyards and cellar, and sells its wine in a shop opposite the entrance.",
        },
        {
          name: "Ikalto or Shuamta",
          text: "Two more monasteries close to Telavi. Pick one if you have a car and want another stop before the drive back.",
        },
        {
          name: "Gombori Pass",
          text: "The mountain road between Telavi and Tbilisi. The surface is good, but it twists and gets snow in winter, so take it in daylight and check that it is open.",
        },
      ],
      drives: [],
      refs: ["transport", "alaverdi", "wikivoyage", "road-status"],
    },
  ],
  season: {
    best: [4, 5, 9, 10],
    closed: [],
    text: "The grape harvest, rtveli, is the reason to choose autumn. In Kakheti it usually starts in late August or early September, but the date moves: 13 August in 2024, by 2 September in 2025 and 10 September in 2026. September is the safest month to see it, and harvest days need booking in advance. April, May and October suit David Gareja better than summer, when it is very hot there. The route can be done all year, though snow can shut the Gombori Pass for a day or so in winter.",
    refs: ["harvest", "harvest-2025", "gareja", "road-status"],
  },
  transport: [
    {
      mode: "car",
      text: "The simplest way to see the monasteries and wineries around Telavi. Hire starts at about 35 US dollars a day. The Kakheti Highway is mostly two lanes, with a newer bypass on the first 35 km out of Tbilisi. British travellers should ask the hire firm about a 1968 international driving permit, which can only be bought in the UK.",
      refs: ["transport", "fcdo"],
    },
    {
      mode: "minibus",
      text: "Tbilisi to Sighnaghi goes from Navtlugi, next to Samgori metro, and costs 15 GEL. Tbilisi to Telavi goes from Ortachala, about a dozen a day between 8.20am and 5pm, or from Samgori, for 12 to 15 GEL. Be there half an hour early. The last van from Sighnaghi to Tbilisi is at 6pm.",
      refs: ["transport"],
    },
    {
      mode: "driver",
      text: "The way to go if everyone wants to taste. Private transfers from Tbilisi to Sighnaghi start at about 170 GEL per car. Shared taxis wait at Isani metro and leave when full, for 25 to 30 GEL a seat to Sighnaghi or 20 GEL to Telavi.",
      refs: ["transport"],
    },
  ],
  costs: [
    {
      what: "Marshrutka, Tbilisi to Sighnaghi",
      price: "15 GEL",
      refs: ["transport"],
    },
    {
      what: "Marshrutka, Tbilisi to Telavi",
      price: "12 to 15 GEL",
      refs: ["transport"],
    },
    {
      what: "Taxi, Sighnaghi to Telavi, per car",
      price: "60 to 70 GEL",
      refs: ["transport"],
    },
    {
      what: "Private transfer, Tbilisi to Sighnaghi, per car",
      price: "from 170 GEL",
      refs: ["transport"],
    },
    {
      what: "Harvest day tour with transfers from Tbilisi, 2026",
      price: "220 to 410 GEL",
      refs: ["harvest"],
    },
  ],
  tips: [
    {
      text: "Check the Gombori Pass before you drive it, above all in winter. Snow closed it to ordinary cars on 9 and 10 December 2026, and a rockfall shut it for two days that October. The Roads Department answers on +995 322 313 076. The highway is the way round.",
      refs: ["road-status", "snow-2026"],
    },
    {
      text: "Without a car, do not put the move from Sighnaghi to Telavi on a Sunday. The only direct van runs on the other six days, at about 9.30am. In the other direction the last one leaves Telavi at 3.15pm.",
      refs: ["transport"],
    },
    {
      text: "Georgia's drink-drive limit is lower than the UK's and the penalties can be severe. If you are tasting, have a driver.",
      refs: ["fcdo"],
    },
    {
      text: "Dress for the monasteries. At Alaverdi women need a long skirt and covered head and shoulders, and men need long trousers and long sleeves. You can hire something at the entrance, but a scarf in your bag is quicker.",
      refs: ["alaverdi"],
    },
    {
      text: "A winery's harvest programme is not always its real harvest. Many run on fixed dates in September and October whatever the grapes are doing, and treading grapes by foot is not always included. Ask what happens on your day before you pay.",
      refs: ["harvest"],
    },
  ],
  questions: [
    {
      q: "Can I visit David Gareja on the way to Kakheti?",
      a: "Yes, with limits. The lower monastery, Lavra, is open. The upper caves of Udabno and the ridge path to them are closed because of a border dispute with Azerbaijan, and guards turn people back. That leaves a visit of 30 to 40 minutes, for a drive of 1.5 to 2 hours from Tbilisi. There is no direct public transport. Carry ID and water, and watch for vipers in warm months.",
      refs: ["gareja"],
    },
    {
      q: "Is one day enough for Kakheti?",
      a: "Enough for Sighnaghi and Bodbe, which are 1.5 to 2.5 hours from Tbilisi each way depending on how you travel. It is not enough for Telavi, Tsinandali and Alaverdi as well: the two towns are about 70 km apart, and the return from Telavi takes another 2 to 3 hours.",
      refs: ["transport"],
    },
    {
      q: "Is there a train from Tbilisi to Sighnaghi or Telavi?",
      a: "No. No passenger trains run between Tbilisi and Kakheti. The choice is a marshrutka, a shared taxi, a private transfer or a hire car.",
      refs: ["transport"],
    },
    {
      q: "When is the wine harvest in Kakheti?",
      a: "It usually starts in late August or early September and there is no fixed date. It had begun by 2 September in 2025 and started on 10 September in 2026, so September is the safest month. Harvest tours sell out, so book, but choose one that can tell you how it handles a late or early year.",
      refs: ["harvest", "harvest-2025"],
    },
    {
      q: "Should I stay in Sighnaghi or Telavi?",
      a: "One night in each is best on this route. If you want a single base, choose Sighnaghi for an old town you can walk around, or Telavi for being close to the wineries, Tsinandali and the monasteries. Telavi also has later vans back to Tbilisi, until about 9pm.",
      refs: ["transport", "wikivoyage"],
    },
  ],
  sources: [
    {
      id: "transport",
      title: "Wander-Lush: Tbilisi to Sighnaghi and Telavi (updated July 2026)",
      url: "https://wander-lush.org/tbilisi-to-sighnaghi-telavi/",
    },
    {
      id: "harvest",
      title: "Wander-Lush: Rtveli, the wine harvest in Georgia (2026)",
      url: "https://wander-lush.org/rtveli-georgia-wine-harvest-events/",
    },
    {
      id: "harvest-2025",
      title: "BM.ge: Grapes processed in Kakheti by 2 September 2025",
      url: "https://bm.ge/en/news/3500-tons-of-grapes-processed-in-kakheti-by-september-2",
    },
    {
      id: "gareja",
      title: "Wander-Lush: David Gareja Monastery (updated March 2026)",
      url: "https://wander-lush.org/david-gareja-monastery-georgia/",
    },
    {
      id: "qvevri",
      title: "UNESCO: Ancient Georgian traditional Qvevri wine-making method",
      url: "https://ich.unesco.org/en/RL/ancient-georgian-traditional-qvevri-wine-making-method-00870",
    },
    {
      id: "tsinandali",
      title: "Georgian Holidays: Tsinandali Museum",
      url: "https://www.georgianholidays.com/attraction/museums-in-regions/Tsinandali-museum",
    },
    {
      id: "bodbe",
      title: "Georgia.travel, the national tourism site: Bodbe",
      url: "https://georgia.travel/villages/bodbe",
    },
    {
      id: "alaverdi",
      title: "Eurasia.travel: Alaverdi Monastery Complex",
      url: "https://eurasia.travel/georgia/alaverdi-monastery/",
    },
    {
      id: "wikivoyage",
      title: "Wikivoyage: Kakheti",
      url: "https://en.wikivoyage.org/wiki/Kakheti",
    },
    {
      id: "road-status",
      title: "The Georgian Guide: Mountain road status (25 December 2026)",
      url: "https://thegeorgianguide.com/plan/road-status/",
    },
    {
      id: "snow-2026",
      title: "SOVA: Traffic restricted because of snow, 10 December 2026",
      url: "https://sovanews.tv/en/2026/12/10/traffic-restricted-on-georgian-roads-due-to-snowfall-and-blizzards/",
    },
    {
      id: "fcdo",
      title: "GOV.UK travel advice for Georgia: safety and security",
      url: "https://www.gov.uk/foreign-travel-advice/georgia/safety-and-security",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Three days in Kakheti from Tbilisi: Sighnaghi and Bodbe, then Telavi, Tsinandali and Alaverdi, with a qvevri wine tasting and one night in each town.",
};
