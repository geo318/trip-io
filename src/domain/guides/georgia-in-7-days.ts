import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "georgia-in-7-days",
  title: "Georgia in 7 days: a first-trip route from Tbilisi",
  summary:
    "One week in Georgia from Tbilisi: Mtskheta, two nights in Kazbegi, a night in Kakheti's wine country and the Uplistsikhe caves, with honest driving times.",
  places: ["tbilisi", "mtskheta", "kazbegi", "signagi", "telavi", "gori"],
  intro: [
    "A week is enough for Tbilisi, the high Caucasus at Kazbegi and the wine region of Kakheti, with one more day trip. It is not enough to add Svaneti or the Black Sea coast without spending most of the week on the road.",
    "This route goes out from Tbilisi and back twice, because the mountains are to the north and the wine is to the east. You sleep in Tbilisi three or four times, in Kazbegi twice and in Sighnaghi once. The two long legs, to Kazbegi and back, are about three hours each.",
    "It works by hire car, with drivers or by minibus. If bad weather shuts the mountain road, swap the order and do Kakheti first.",
  ],
  days: [
    {
      title: "Arrive in Tbilisi",
      text: [
        "Keep the first day for the city and do not drive. From the airport, bus 337 runs to Station Square, where you can change to the metro. A metro ride costs 1 GEL. For taxis, book through an app instead of stopping one in the street.",
        "Protests have been held at Parliament on Rustaveli Avenue since November 2024. They can grow on Saturday evenings and political anniversaries, so check before you plan an evening there and keep away from large crowds.",
      ],
      stops: [
        {
          name: "Tbilisi old town",
          text: "Spend the afternoon here on foot. You are back in the city on days 4 and 6, so there is no need to see it all at once.",
        },
        {
          name: "Rustaveli Avenue",
          text: "The central avenue with the Parliament building. Walk it by day, and choose another way round if a demonstration is on.",
        },
      ],
      drives: [],
      sleep: "Tbilisi",
      refs: ["to-kazbegi", "fcdo"],
    },
    {
      title: "Mtskheta and the Military Highway to Kazbegi",
      text: [
        "The drive to Stepantsminda, the town most people call Kazbegi, is about 150 km. It takes around 2 hours 45 minutes in summer without stops and 3 to 3.5 hours on an average day. With stops, allow 6 to 8 hours. Leave by 9am so that you are not on the mountain part after dark.",
        "The ordinary marshrutka goes straight through, with one short break. To stop on the way you need a car, a driver, or one of the tourist vans that sometimes run in high season, stop at Ananuri and the Friendship Monument, and cost about double.",
      ],
      stops: [
        {
          name: "Mtskheta",
          text: "The old capital of eastern Georgia and a World Heritage site. See Svetitskhoveli Cathedral in the town and the 6th-century Jvari church above the meeting of two rivers. If you are going by van, visit it from Tbilisi on another day.",
        },
        {
          name: "Ananuri Fortress",
          text: "The fortress where most people stop on the way up. Tourist vans give it about 20 minutes.",
        },
        {
          name: "Pasanauri",
          text: "A village on the highway known for khinkali, the Georgian dumplings. A sensible place for lunch.",
        },
        {
          name: "Friendship Monument and Jvari Pass",
          text: "The last stop is a monument with a view. After it the road goes over the pass, between Gudauri and Kazbegi. Snow and avalanche risk close this stretch at times in winter.",
        },
      ],
      drives: [{ from: "Tbilisi", to: "Stepantsminda", km: 152, minutes: 180 }],
      sleep: "Stepantsminda",
      refs: ["to-kazbegi", "kazbegi", "mtskheta"],
    },
    {
      title: "Gergeti Trinity Church and the Dariali Gorge",
      text: [
        "Two nights here give you one full day, and a second chance at a view, because the town sits at 1,740 m and is often in cloud. Go up to the church as soon as the sky is clear.",
        "In the afternoon take a car or taxi along the Dariali Gorge towards the Russian border. We leave out Juta: its road collapsed in June 2025, and a year later the last 2.6 km were still closed to cars. If you want to go, ask in town and expect to walk that part.",
      ],
      stops: [
        {
          name: "Gergeti Trinity Church",
          text: "The church above the town. The walk takes 2 to 3 hours there and back, so allow four with time at the top. The road is asphalted, so an ordinary car can manage it outside winter in about 20 minutes each way.",
        },
        {
          name: "Dariali Gorge and monastery",
          text: "The gorge runs for almost 20 km between Stepantsminda and the border. The Dariali monastery complex in it has a café run by the monks.",
        },
        {
          name: "Gveleti waterfalls",
          text: "About an hour's walk from the highway in the gorge. Skip it if you have already walked to Gergeti and the weather is turning.",
        },
      ],
      drives: [],
      sleep: "Stepantsminda",
      refs: ["kazbegi", "to-kazbegi", "gergeti", "juta"],
    },
    {
      title: "Back down to Tbilisi",
      text: [
        "The way down takes 2.5 to 3.5 hours, depending on traffic and weather. Marshrutkas are listed from 7am to 6pm, but the last few are often cancelled when there are too few passengers, and in winter you should be away by 2pm.",
        "Do not try to go straight on to Kakheti. It would add another 1.5 to 2.5 hours after the mountain road. Spend the rest of the day in Tbilisi and set off fresh in the morning.",
      ],
      stops: [
        {
          name: "Gergeti, if it was cloudy",
          text: "Keep the early morning free for a second try. A taxi up, about 45 minutes at the top and the ride back takes under two hours.",
        },
        {
          name: "Tbilisi",
          text: "The afternoon and evening are for whatever you left out on the first day.",
        },
      ],
      drives: [{ from: "Stepantsminda", to: "Tbilisi", km: 152, minutes: 180 }],
      sleep: "Tbilisi",
      refs: ["from-kazbegi", "kazbegi", "to-kakheti"],
    },
    {
      title: "Sighnaghi and Bodbe Monastery",
      text: [
        "Sighnaghi is 1.5 to 2 hours from Tbilisi by car. Marshrutkas leave from Navtlugi, beside Samgori metro station, six times a day between 9am and 6pm, and take 2 to 2.5 hours.",
        "See Bodbe first and leave the evening for the old town and a glass of local wine. Kakheti's traditional wine is made in qvevri, clay vessels buried in the ground, where the juice stays with its skins for five to six months.",
      ],
      stops: [
        {
          name: "Bodbe Monastery",
          text: "A working convent near Sighnaghi, where St Nino, who brought Christianity to Georgia, is said to be buried. Her spring, visited by pilgrims all year, is part of the site.",
        },
        {
          name: "Sighnaghi old town",
          text: "Old streets inside town walls, and a museum that shows work by Pirosmani. Small enough to see on foot in an afternoon.",
        },
      ],
      drives: [],
      sleep: "Sighnaghi",
      refs: ["to-kakheti", "bodbe", "wikivoyage", "qvevri"],
    },
    {
      title: "Tsinandali, Telavi and the Gombori Pass",
      text: [
        "Telavi is about 70 km from Sighnaghi, around 90 minutes by car. See Tsinandali, stop at one winery, then return to Tbilisi over the Gombori Pass, a paved mountain road that takes 2 to 2.5 hours. That makes about four hours of driving, so leave by 9.30am. If there is snow, take the highway from Telavi instead, about three hours.",
        "By public transport the one direct van leaves Sighnaghi at about 9.30am, but not on Sundays. From Telavi, vans go back to Tbilisi roughly every hour until 9pm.",
      ],
      stops: [
        {
          name: "Tsinandali Estate",
          text: "The house and garden of the poet Alexander Chavchavadze, who bottled his first wine here in 1841. About 10 km from Telavi, and listed as open daily from 10am to 6pm. Ring first on a Monday or in winter.",
        },
        {
          name: "Telavi",
          text: "The capital of Kakheti, with King Erekle II's palace and a very old plane tree. A good place for lunch before the pass.",
        },
      ],
      drives: [{ from: "Sighnaghi", to: "Telavi", km: 70, minutes: 90 }],
      sleep: "Tbilisi",
      refs: ["to-kakheti", "tsinandali", "wikivoyage", "road-status"],
    },
    {
      title: "Day trip to the Uplistsikhe caves near Gori",
      text: [
        "The last day is the one to drop if your flight is early. If it leaves at night, there is time for Uplistsikhe, a town cut into rock about 80 km from Tbilisi and a little over 90 minutes by road. You need about an hour and a half there.",
        "By public transport, take a marshrutka from Didube to Gori and a taxi for the last 15 km. Ask the driver to wait, because taxis are hard to find at the site. Avoid a Monday: sources disagree on whether the caves are open.",
      ],
      stops: [
        {
          name: "Uplistsikhe",
          text: "Rock-cut halls and chambers in a place first settled in the second millennium BC. The rock is rough and can be slippery, and there is hardly any shade, so wear proper shoes and go early in summer.",
        },
        {
          name: "Gori",
          text: "The nearest town, and where the vans from Tbilisi stop. Change here for the caves.",
        },
      ],
      drives: [
        { from: "Tbilisi", to: "Uplistsikhe", km: 80, minutes: 95 },
        { from: "Uplistsikhe", to: "Tbilisi", km: 80, minutes: 95 },
      ],
      refs: ["uplistsikhe", "uplistsikhe-hours"],
    },
  ],
  season: {
    best: [6, 9, 10],
    closed: [],
    text: "Early June, September and October suit the whole route. Kazbegi is crowded in July and August, May is its wettest month, and the grape harvest in Kakheti usually starts in late August or early September. In winter the road to Kazbegi stays officially open, but snow and avalanche risk can shut the pass for hours and sometimes for one to three days. It closed five times between late November and 18 December 2026. If you come then, do not put Kazbegi at the end of the week, where a closure could cost you your flight.",
    refs: ["kazbegi", "to-kazbegi", "harvest", "road-status"],
  },
  transport: [
    {
      mode: "car",
      text: "Useful for days 2 to 6, not needed in Tbilisi. Hire starts at about 30 to 35 US dollars a day. The Kazbegi road carries hundreds of lorries, narrows to one lane in places and requires winter tyres in the cold months. British travellers may be asked for a 1968 international driving permit, sold only in the UK.",
      refs: ["to-kazbegi", "to-kakheti", "fcdo"],
    },
    {
      mode: "minibus",
      text: "Marshrutkas cover every leg. Kazbegi and Gori vans leave from Didube, Sighnaghi vans from Navtlugi beside Samgori metro. They go when full, so arrive 30 to 45 minutes early with cash. Kazbegi vans may not run on Orthodox Easter, Orthodox Christmas or New Year's Day.",
      refs: ["to-kazbegi", "to-kakheti", "uplistsikhe"],
    },
    {
      mode: "driver",
      text: "A middle way: pay for a car with a driver on the two legs with the most stops, days 2 and 6, and use vans for the rest. Private transfers start at about 190 GEL per car from Tbilisi to Kazbegi and 130 GEL from Telavi to Tbilisi. Agree the stops before you set off.",
      refs: ["to-kazbegi", "to-kakheti"],
    },
  ],
  costs: [
    {
      what: "Marshrutka, Tbilisi to Kazbegi",
      price: "20 GEL",
      refs: ["to-kazbegi"],
    },
    {
      what: "Private transfer, Tbilisi to Kazbegi, per car",
      price: "from 190 GEL",
      refs: ["to-kazbegi"],
    },
    {
      what: "Taxi to Gergeti church and back, per car",
      price: "50 to 80 GEL",
      refs: ["kazbegi", "gergeti"],
    },
    {
      what: "Marshrutka, Tbilisi to Sighnaghi",
      price: "15 GEL",
      refs: ["to-kakheti"],
    },
    {
      what: "Taxi, Sighnaghi to Telavi, per car",
      price: "60 to 70 GEL",
      refs: ["to-kakheti"],
    },
    {
      what: "Marshrutka, Telavi to Tbilisi",
      price: "15 GEL",
      refs: ["to-kakheti"],
    },
  ],
  tips: [
    {
      text: "Pick your starting day. If day 1 is a Tuesday, day 6 is a Sunday, when the van from Sighnaghi to Telavi does not run, and day 7 is a Monday, when the Uplistsikhe caves may be shut. State museum-reserves can also close at Easter, as they did on 12 and 13 April 2026.",
      refs: ["to-kakheti", "uplistsikhe-hours", "easter"],
    },
    {
      text: "Check the Kazbegi road on the morning you leave, above all in winter. The Roads Department gives closures by phone on +995 322 313 076. There is no other road there from Tbilisi.",
      refs: ["to-kazbegi"],
    },
    {
      text: "Do not count on the new Kvesheti to Kobi tunnel to shorten the drive. In October 2025 the infrastructure minister expected full use in 2027, with a large bridge still to finish, and that December the deputy minister said 2028.",
      refs: ["tunnel", "tunnel-2028"],
    },
    {
      text: "A rule against minibuses on trips of more than 150 km has been postponed to 2027, and the Kazbegi run is just over that. If you travel in 2027, check that the vans are still going before you rely on them.",
      refs: ["from-kazbegi", "to-kazbegi"],
    },
    {
      text: "Pack for churches. At Gergeti everyone needs covered legs and shoulders, and women cover their hair. There are wraps to borrow at the door, but your own light scarf is easier.",
      refs: ["kazbegi"],
    },
    {
      text: "Do not drive after tasting wine. The legal limit is lower than in the UK and penalties can be severe. Roads outside the towns are also often badly lit, with animals on them.",
      refs: ["fcdo"],
    },
  ],
  questions: [
    {
      q: "Is 7 days enough for Georgia?",
      a: "For a first visit, yes, if you keep to the east: Tbilisi, Kazbegi and Kakheti, plus a day trip. Kazbegi needs two nights to give you one full day there, and Kakheti deserves at least one. If you want the week to be slower, drop Uplistsikhe and stay a second night in Kakheti.",
      refs: ["kazbegi", "to-kakheti"],
    },
    {
      q: "Can I see Kazbegi as a day trip from Tbilisi?",
      a: "You can, but it means about six hours on the road and more with stops, and the mountain is often hidden by cloud. Two nights is the better plan. If you only have one day, go by car or with a driver in the long days of summer, because the road should not be driven after dark.",
      refs: ["to-kazbegi", "kazbegi"],
    },
    {
      q: "Do I need a car for a week in Georgia?",
      a: "No. Marshrutkas reach Kazbegi, Sighnaghi, Telavi and Gori. What you lose is the stops: the ordinary Kazbegi van does not pause at Ananuri or the viewpoints, and there is only one direct van a day from Sighnaghi to Telavi, none on Sunday. Paying a driver for those two days solves most of it.",
      refs: ["to-kazbegi", "to-kakheti", "uplistsikhe"],
    },
    {
      q: "Is the road to Kazbegi open in winter?",
      a: "Usually. It is kept open all year, but the pass between Gudauri and Kobi closes when there is heavy snow or avalanche risk, mostly for hours and occasionally for one to three days. Winter tyres are compulsory. Travel early in the day, and leave a spare day before your flight.",
      refs: ["to-kazbegi", "from-kazbegi"],
    },
    {
      q: "Can I add David Gareja to this week?",
      a: "Only by dropping something, and it is hard to recommend. The upper caves of Udabno and the ridge path are closed because of a border dispute with Azerbaijan. The lower monastery is open, but takes only 30 to 40 minutes to see, for a drive of 1.5 to 2 hours each way from Tbilisi.",
      refs: ["gareja"],
    },
  ],
  sources: [
    {
      id: "to-kazbegi",
      title: "Wander-Lush: Tbilisi to Kazbegi (updated September 2026)",
      url: "https://wander-lush.org/tbilisi-to-kazbegi/",
    },
    {
      id: "from-kazbegi",
      title: "Wander-Lush: Kazbegi to Tbilisi (updated May 2026)",
      url: "https://wander-lush.org/kazbegi-to-tbilisi/",
    },
    {
      id: "kazbegi",
      title: "Wander-Lush: Visiting Kazbegi (updated September 2026)",
      url: "https://wander-lush.org/visit-kazbegi-georgia-travel-guide-tips/",
    },
    {
      id: "gergeti",
      title: "Wander-Lush: Gergeti Trinity Church hike (updated March 2026)",
      url: "https://wander-lush.org/kazbegi-to-gergeti-trinity-church-hike-guide/",
    },
    {
      id: "juta",
      title: "Wander-Lush: Juta hike (updated June 2026)",
      url: "https://wander-lush.org/juta-georgia-hike/",
    },
    {
      id: "mtskheta",
      title: "UNESCO World Heritage: Historical Monuments of Mtskheta",
      url: "https://whc.unesco.org/en/list/708",
    },
    {
      id: "road-status",
      title: "The Georgian Guide: Mountain road status (25 December 2026)",
      url: "https://thegeorgianguide.com/plan/road-status/",
    },
    {
      id: "tunnel",
      title: "BM.ge: Kvesheti-Kobi highway completion pushed to 2027",
      url: "https://bm.ge/en/news/kvesheti-kobi-highway-completion-pushed-to-2027-as-bridge-construction-faces-weather-delays",
    },
    {
      id: "tunnel-2028",
      title: "Caliber: Georgia says new highway to open in 2028, December 2025",
      url: "https://caliber.az/en/post/georgia-says-new-highway-to-russia-to-open-in-2028",
    },
    {
      id: "to-kakheti",
      title: "Wander-Lush: Tbilisi to Sighnaghi and Telavi (updated July 2026)",
      url: "https://wander-lush.org/tbilisi-to-sighnaghi-telavi/",
    },
    {
      id: "harvest",
      title: "Wander-Lush: Rtveli, the wine harvest in Georgia (2026)",
      url: "https://wander-lush.org/rtveli-georgia-wine-harvest-events/",
    },
    {
      id: "qvevri",
      title: "UNESCO: Ancient Georgian traditional Qvevri wine-making method",
      url: "https://ich.unesco.org/en/RL/ancient-georgian-traditional-qvevri-wine-making-method-00870",
    },
    {
      id: "bodbe",
      title: "Georgia.travel, the national tourism site: Bodbe",
      url: "https://georgia.travel/villages/bodbe",
    },
    {
      id: "tsinandali",
      title: "Georgian Holidays: Tsinandali Museum",
      url: "https://www.georgianholidays.com/attraction/museums-in-regions/Tsinandali-museum",
    },
    {
      id: "wikivoyage",
      title: "Wikivoyage: Kakheti",
      url: "https://en.wikivoyage.org/wiki/Kakheti",
    },
    {
      id: "uplistsikhe",
      title: "Wander-Lush: Uplistsikhe Cave Town (updated February 2023)",
      url: "https://wander-lush.org/uplistsikhe-cave-town-guide/",
    },
    {
      id: "uplistsikhe-hours",
      title: "Madloba: Uplistsikhe museum-reserve, hours (23 December 2026)",
      url: "https://madloba.info/en/region-shida-kartli/museums/istoriko-arkhitekturnyi-muzei-zapovednik-uplitsikhe",
    },
    {
      id: "easter",
      title: "Georgia Today: Museum-reserves over the Easter holidays, 2026",
      url: "https://georgiatoday.ge/selected-georgian-museum-reserves-to-remain-open-during-holidays/",
    },
    {
      id: "gareja",
      title: "Wander-Lush: David Gareja Monastery (updated March 2026)",
      url: "https://wander-lush.org/david-gareja-monastery-georgia/",
    },
    {
      id: "fcdo",
      title: "GOV.UK travel advice for Georgia: safety and security",
      url: "https://www.gov.uk/foreign-travel-advice/georgia/safety-and-security",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Seven days in Georgia, starting and ending in Tbilisi: Mtskheta, two nights in Kazbegi, Sighnaghi and Telavi in Kakheti, and a day trip to Uplistsikhe.",
};
