import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "batumi-and-adjara",
  title: "Batumi and mountain Adjara: a 3-day route",
  summary:
    "Three days in Batumi and the Adjara mountains: the four-hour train from Tbilisi, the botanical garden, Gonio fortress, Makhuntseti and the road to Khulo.",
  places: ["tbilisi", "batumi", "khelvachauri", "keda", "shuakhevi", "khulo"],
  intro: [
    "Batumi is a city on Georgia's Black Sea coast, and the mountains of Adjara begin a short drive behind it. Three days are enough for the seafront, a botanical garden of more than 100 hectares, a Roman fortress and a day up the valley towards Khulo.",
    "You do not need a car for the first two days. The train from Tbilisi now takes about four hours, and the garden and the fortress are both within about 12 km of the centre. For the mountain day, use a car, a driver or the minibuses that go up the valley.",
    "The one thing to settle early is the Goderdzi Pass, above Khulo. In winter snow closes it, and many rental firms do not let their cars go over it at any time of year. The route below turns round before it. In snow, turn round lower down, at Makhuntseti.",
  ],
  days: [
    {
      title: "Tbilisi to Batumi by train, then the seafront",
      text: [
        "Take the morning train, which left Tbilisi at 8:05 in autumn 2026 and takes about four hours. That puts you in Batumi at about midday. By road it is 350 km, about 4.5 hours without stops and five to six with them.",
        "Batumi Central station is about 4 km north of the Boulevard. City buses run from it for 70 tetri and a Bolt taxi to the centre was 10 to 12 GEL in 2026. Leave your bags and keep the afternoon for the seafront.",
      ],
      stops: [
        {
          name: "Tbilisi Central station",
          text: "Come 20 to 30 minutes early with your passport. Tickets are sold online or at the station, and summer trains fill up.",
        },
        {
          name: "Batumi Boulevard",
          text: "The seafront promenade, and the easiest first walk in the city. It needs no planning, so it suits an afternoon after a train.",
        },
      ],
      drives: [{ from: "Tbilisi", to: "Batumi", km: 350, minutes: 270 }],
      sleep: "Batumi",
      refs: ["train-guide", "train-times", "four-hours"],
    },
    {
      title: "The botanical garden and Gonio fortress",
      text: [
        "Go to the garden first. It lies 9 to 10 km north of the city on the headland called Mtsvane Kontskhi, or Green Cape, and covers more than 100 hectares. Allow three to four hours on foot. Minibus 31 takes about half an hour from the centre.",
        "Gonio is on the other side of Batumi, about 12 km south, so you come back through the city between the two. The museum there closes at 18:00. Leave the garden by early afternoon and you have time for both without hurrying.",
      ],
      stops: [
        {
          name: "Batumi Botanical Garden",
          text: "Nine plant sections and three parks, with views over the sea. The main paved path is 2.7 km long, and electric cars carry people who would rather not walk it.",
        },
        {
          name: "Gonio-Apsaros fortress",
          text: "A fortress from the 1st century AD, held in turn by Romans, Byzantines and Ottomans. A small hall shows part of what was dug up here. The jewellery of the Gonio treasure is kept in the Adjara State Museum instead.",
        },
      ],
      drives: [],
      sleep: "Batumi",
      refs: ["garden-guide", "garden-ajara", "gonio-ajara", "gonio-gobatumi"],
    },
    {
      title: "Up the valley to Makhuntseti and Khulo",
      text: [
        "The road to Akhaltsikhe follows the river inland. Makhuntseti is about 30 km out, 40 to 50 minutes by car. Khulo is at about kilometre 80. The whole 170 km to Akhaltsikhe takes close to five hours, so at that pace count on more than two hours to Khulo and the same back.",
        "Turn round at Khulo and come back the same way. Do not plan on a train the same evening: the last one we found for October 2026 left Batumi at 16:50, though summer may add a later one. Sleep a third night in Batumi and take the morning train.",
      ],
      stops: [
        {
          name: "Makhuntseti",
          text: "A waterfall, free to visit, and a restored medieval stone bridge over the Adjaristskali, known as Queen Tamar's bridge. If you have only half a day, turn back here.",
        },
        {
          name: "Dandalo bridge",
          text: "A second stone arch, from the 9th or 10th century, with a span of 20 m. You can walk over it. Stay back from the water, whose level can jump without warning.",
        },
        {
          name: "Khulo",
          text: "The last town before the climb to the pass. The old cable car across the valley to Tago was closed for repairs in 2026, so do not come only for that.",
        },
      ],
      drives: [
        { from: "Batumi", to: "Khulo", km: 80, minutes: 140 },
        { from: "Khulo", to: "Batumi", km: 80, minutes: 140 },
      ],
      sleep: "Batumi",
      refs: ["makhuntseti", "upper-adjara", "roads-december", "train-times"],
    },
  ],
  season: {
    best: [5, 6, 9, 10],
    closed: [],
    text: "The city and the garden can be visited all year. What changes is the mountain road. The Goderdzi Pass closes in winter: in 2026 it was reported open again in late April, and by 12 December the section beyond the resort was shut to all vehicles, with only four-wheel drive allowed from Khulo up to the resort. The alpine garden near the pass opens from 15 May to 15 October. In July and August trains to Batumi sell out, so May, June, September and early October are easier.",
    refs: ["upper-adjara", "roads-december", "train-guide", "garden-guide"],
  },
  transport: [
    {
      mode: "train",
      text: "At least two trains a day each way all year, more in summer. In October 2026 they left Tbilisi at 8:05 and 17:10, and Batumi at 8:00 and 16:50. Other guides give different times, so check when you book. The ride has taken about four hours since August 2026, so older guides that say five or more are out of date.",
      refs: ["train-guide", "train-times", "four-hours"],
    },
    {
      mode: "car",
      text: "Useful for the third day only. The valley road is sealed as far as Dioknisi, above Khulo, with some single-lane stretches. If you want to go on over the Goderdzi Pass, ask the rental firm for permission in writing: most of them forbid it, including some of the large international names.",
      refs: ["upper-adjara"],
    },
    {
      mode: "minibus",
      text: "Minibuses from Batumi towards Keda or Khulo pass Makhuntseti. From Tbilisi, minibuses leave Didube station from 7:15 and take five to seven hours for 35 GEL, so the train is faster for the same money. In the city, minibus 31 goes to the garden.",
      refs: ["makhuntseti", "train-guide", "garden-guide"],
    },
    {
      mode: "driver",
      text: "A private car from Tbilisi to Batumi costs about 300 to 350 GEL for the whole vehicle and takes four to five hours. A driver for the valley day also spares you the narrow parts of the road. Agree the turning point and the waiting time before you leave.",
      refs: ["train-guide", "upper-adjara"],
    },
    {
      mode: "plane",
      text: "There are about four flights a week from Tbilisi, more in summer, about 45 minutes in the air, at 150 to 345 GEL one way in 2026. The airport is about 6 km from the centre of Batumi. With the train at four hours, flying saves little time.",
      refs: ["train-guide"],
    },
  ],
  costs: [
    {
      what: "Train, Tbilisi to Batumi, second class",
      price: "35 GEL",
      refs: ["train-guide"],
    },
    {
      what: "Train, Tbilisi to Batumi, first class",
      price: "75 GEL",
      refs: ["train-guide"],
    },
    {
      what: "Botanical garden, foreign adult",
      price: "20 to 25 GEL",
      refs: ["garden-guide", "garden-ajara"],
    },
    {
      what: "Electric car inside the garden, one way",
      price: "10 GEL",
      refs: ["garden-guide"],
    },
    {
      what: "Gonio fortress and museum",
      price: "10 GEL",
      refs: ["gonio-ajara"],
    },
    {
      what: "Bolt taxi from the centre to the garden",
      price: "about 15 GEL",
      refs: ["garden-guide"],
    },
  ],
  tips: [
    {
      text: "Buy July and August train tickets about 20 days ahead. They sell out in those months. Business class is the exception: it goes on sale only 24 hours before departure.",
      refs: ["train-guide"],
    },
    {
      text: "Check the garden's closing time before an afternoon visit. The regional tourist office lists 9:00 to 20:00, while a guide updated in February 2026 gives 17:30 as the end of the day.",
      refs: ["garden-ajara", "garden-guide"],
    },
    {
      text: "Carry a rain jacket in the garden, even if the morning is clear. Heavy showers can arrive with little warning on this coast.",
      refs: ["garden-guide"],
    },
    {
      text: "Do not trust a map that sends you from Batumi to Akhaltsikhe over the Goderdzi Pass between November and April. Look at the Roads Department's notices on the day, and be ready to go round through Khashuri.",
      refs: ["roads-december", "vardzia-transport"],
    },
    {
      text: "Expect roadworks above Khulo. In June 2026, 41 of the 47 km between Khulo and Zarzma had new asphalt, and in July the regional government said the rest was due by the end of the year. We found no report that it is finished.",
      refs: ["ajara-june", "ajara-july"],
    },
  ],
  questions: [
    {
      q: "How long is the train from Tbilisi to Batumi?",
      a: "About four hours. The head of Georgian Railway announced the shorter time in August 2026, after work on the track; before that it was more than five. The trains also stop at Kopitnari for Kutaisi airport, at Ureki and at Kobuleti.",
      refs: ["four-hours", "train-guide"],
    },
    {
      q: "Can you drive from Batumi to Vardzia over the Goderdzi Pass?",
      a: "From about May to October, yes. It is 170 km to Akhaltsikhe, close to five hours, and Vardzia is another 60 km. In June 2026 a few kilometres above Khulo were still unsealed. It does not need a four-wheel drive in season, but your rental firm must allow it. In winter go round by Khashuri, which takes six to seven hours to Vardzia.",
      refs: ["upper-adjara", "vardzia-transport"],
    },
    {
      q: "Do you need a car in Batumi?",
      a: "Not for the city, the garden or Gonio. Buses, minibuses and Bolt taxis cover the city and the garden. For Gonio the city's tourist site lists buses 16 and 17 and minibuses 33 and 88, but the page has no date, so ask before you wait for one. A car or a driver helps on the day in the valley, where you want to stop at the bridges and turn back when you choose.",
      refs: ["garden-guide", "gonio-gobatumi", "makhuntseti"],
    },
    {
      q: "Is mountain Adjara worth a day in winter?",
      a: "Makhuntseti is only about 30 km from the coast, and the road that far was not on the list of restrictions on 12 December 2026. Above Khulo it was: four-wheel drive only up to the Goderdzi resort, and closed beyond it. In winter plan Makhuntseti and Dandalo, and go to Khulo only if the road report is good.",
      refs: ["makhuntseti", "roads-december", "upper-adjara"],
    },
  ],
  sources: [
    {
      id: "train-guide",
      title:
        "Wander-Lush: Tbilisi to Batumi by train, bus and car (August 2026)",
      url: "https://wander-lush.org/tbilisi-to-batumi-train-bus/",
    },
    {
      id: "train-times",
      title: "Madloba: Tbilisi to Batumi by train (October 2026)",
      url: "https://madloba.info/blog/transport-in-georgia/to-batumi-from-tbilisi-by-train/",
    },
    {
      id: "four-hours",
      title: "Georgia Today: Tbilisi-Batumi train time cut to four hours",
      url: "https://georgiatoday.ge/georgian-railway-ceo-abashidze-tbilisi-batumi-train-time-cut-to-four-hours/",
    },
    {
      id: "garden-guide",
      title: "Wander-Lush: visiting Batumi Botanical Garden (February 2026)",
      url: "https://wander-lush.org/batumi-botanical-garden/",
    },
    {
      id: "garden-ajara",
      title: "Visit Ajara: Batumi Botanical Garden",
      url: "https://www.visitajara.com/en/sights/3",
    },
    {
      id: "gonio-ajara",
      title: "Visit Ajara: Gonio-Apsaros Museum-Reserve",
      url: "https://www.visitajara.com/en/sights/86",
    },
    {
      id: "gonio-gobatumi",
      title: "GoBatumi: Gonio-Apsaros fortress museum",
      url: "https://gobatumi.com/en/catalog/gonio-afsarosis-cikhe-muzeumi",
    },
    {
      id: "makhuntseti",
      title: "Madloba: getting to Makhuntseti from Batumi (October 2026)",
      url: "https://madloba.info/en/faq/sights-and-tours/makhuntseti-waterfall/",
    },
    {
      id: "upper-adjara",
      title: "Wander-Lush: Upper Adjara and the Batumi-Akhaltsikhe road",
      url: "https://wander-lush.org/upper-adjara-travel-guide/",
    },
    {
      id: "vardzia-transport",
      title: "Wander-Lush: how to get to Vardzia (September 2026)",
      url: "https://wander-lush.org/how-to-get-to-vardzia-georgia/",
    },
    {
      id: "ajara-june",
      title: "Government of Ajara: highland infrastructure, June 2026",
      url: "https://government.ajara.gov.ge/en/news/zurab-pataradze-inspects-planned-and-ongoing-infrastructure-projects-in-ajara-highlands",
    },
    {
      id: "ajara-july",
      title: "Government of Ajara: mountain road projects, July 2026",
      url: "https://government.ajara.gov.ge/en/news/chairman-of-the-government-of-ajara-inspects-major-road-infrastructure-projects-in-mountainous-ajara",
    },
    {
      id: "roads-december",
      title: "Sova News: road restrictions in Georgia, 12 December 2026",
      url: "https://sovanews.tv/en/2026/12/12/frost-and-heavy-snowfall-prompt-traffic-restrictions-on-several-roads-in-georgia/amp/",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Three days in Batumi and Adjara, coming from Tbilisi by train. I'd like the botanical garden, Gonio, Makhuntseti and the mountain road to Khulo.",
};
