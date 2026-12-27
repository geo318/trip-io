import type { Guide } from "./guide.ts";

export const guide: Guide = {
  slug: "svaneti-mestia-ushguli",
  title: "Upper Svaneti in 5 days: Mestia, Koruldi and Ushguli",
  summary:
    "Five days in Upper Svaneti: how to reach Mestia by train, minibus or plane, which walks to choose, the road to Ushguli, and when snow shuts the pass.",
  places: ["zugdidi", "mestia", "ushguli"],
  intro: [
    "Upper Svaneti is far from everywhere: about 460 km and at least eight hours by road from Tbilisi. Five days is a sensible minimum, because getting in takes one of them and getting out takes most of another.",
    "The plan below gives two full days to Mestia, one short walk and one long one, then a night in Ushguli. You do not need a car. The road between the two is now sealed, and shared cars and taxis run along it in season.",
    "If you would rather walk to Ushguli, the trail from Mestia takes three or four days and has beds in the villages on the way. It replaces the road, so allow about a week in all.",
  ],
  days: [
    {
      title: "Tbilisi or Kutaisi to Mestia",
      text: [
        "From Tbilisi, the morning train leaves at 8:15 and reaches Zugdidi at about 13:36. Minibuses wait at the station and take around four hours to climb to Mestia, so you arrive in the early evening. The same train stops at Rioni, near Kutaisi, at about 11:03 and at Kutaisi Airport at about 11:22.",
        "Direct minibuses save the change. From Tbilisi they leave at 7:00 and take nine to ten hours. From Kutaisi the official time is 10:00, but in summer the first can fill and go before 8:00, so be there by 7:00.",
      ],
      stops: [
        {
          name: "Zugdidi railway station",
          text: "The change from train to minibus. Three or four vans meet the train in high season. They are less dependable from about January to March.",
        },
        {
          name: "Mestia",
          text: "The main town of Upper Svaneti and your base for three nights.",
        },
      ],
      drives: [{ from: "Zugdidi", to: "Mestia", km: 140, minutes: 240 }],
      sleep: "Mestia",
      refs: ["wl-tbilisi", "wl-kutaisi", "wl-train", "wl-zagari"],
    },
    {
      title: "Mestia: the museum, a tower and the Chalaadi glacier",
      text: [
        "Keep the first full day easy. The walk to the foot of the Chalaadi glacier is about 5 km there and back with 270 m of climbing, and takes two hours or a little more. Take a taxi to the trailhead: the first 8 km out of Mestia are a dusty road beside dam works.",
        "Spend the rest of the day in town. The Svaneti museum deserves two hours, and it is the thing to save for rain.",
      ],
      stops: [
        {
          name: "Chalaadi glacier",
          text: "A short forest walk, usually possible from April to November. Rocks roll down off the ice, so go no further than the boulder painted with the word STOP.",
        },
        {
          name: "Svaneti Museum of History and Ethnography",
          text: "Icons, manuscripts, coins and objects from daily life in the valley. Listed as open 10:00 to 18:00 and closed on Mondays.",
        },
        {
          name: "A Svan tower",
          text: "Several are open for a small fee. The Ratiani tower, from the 11th century, charges about 15 GEL and has a tour in English.",
        },
      ],
      drives: [],
      sleep: "Mestia",
      refs: ["ct-dayhikes", "wl-itinerary", "gt-museum", "madloba-museum"],
    },
    {
      title: "The Koruldi lakes, on foot or by jeep",
      text: [
        "This is the big day out from Mestia. On foot it is 16 to 21 km there and back with roughly 1,500 m of climbing, about seven hours without long stops. The lakes are under snow until about early June.",
        "The other way is a driver with a 4x4. The track is very rough, and the 2026 rate was 350 GEL for a car or 80 GEL for a seat, about three hours in all. You can also ride one way and walk the other. Check the forecast when you reach Mestia: if tomorrow looks clearer than the day after, do this day first.",
      ],
      stops: [
        {
          name: "The cross above Mestia",
          text: "A viewpoint some 780 m above the town, about two and a half hours up on foot. It is a fair half-day walk by itself.",
        },
        {
          name: "Koruldi lakes",
          text: "The turning point of the walk, best in clear weather. Swimming is not advised. The ridge above is steep and exposed, so leave it alone unless you are fit and easy with heights.",
        },
      ],
      drives: [],
      sleep: "Mestia",
      refs: ["ct-koruldi", "ct-dayhikes", "tct-dayhikes", "wl-itinerary"],
    },
    {
      title: "The road to Ushguli",
      text: [
        "Ushguli is 47 km beyond Mestia. The road was finished in 2024 and is sealed, so the drive takes an hour to an hour and a half. Rockfall, landslides and avalanches still close it from time to time, so ask in Mestia that morning.",
        "Most people come for a few hours and leave. Staying the night gives you the evening and early morning in the village. Fill the tank in Mestia, as Ushguli has no proper petrol station.",
      ],
      stops: [
        {
          name: "Chazhashi",
          text: "The part of Ushguli with the densest group of old defensive houses: more than 200 are still standing.",
        },
        {
          name: "Lamaria church",
          text: "The 11th-century church of Ushguli, and the one sight here to make time for besides the towers.",
        },
      ],
      drives: [{ from: "Mestia", to: "Ushguli", km: 47, minutes: 75 }],
      sleep: "Ushguli",
      refs: ["wl-zagari", "wl-itinerary", "ttw-access"],
    },
    {
      title: "Out over the Zagari Pass, or back through Mestia",
      text: [
        "In summer you can leave the other way, over the 2,620 m Zagari Pass to Lentekhi and on to Kutaisi, about four hours in total. Most of it is asphalt or concrete, with short gravel stretches, landslide zones and shallow water across the road. A private car cost from about 400 GEL in 2026. No minibus goes this way.",
        "Without a car, look at the clock first. The minibuses to Tbilisi and Kutaisi usually leave Mestia at 8:00, which is hard to make from Ushguli. A midday one may run in high season, but do not rely on it. If you need the 8:00, see Ushguli as a day trip and sleep the last night in Mestia.",
      ],
      stops: [
        {
          name: "Zagari Pass",
          text: "The high point between Ushguli and Lentekhi. Usually open from about the end of May or early June until mid-October or early November.",
        },
        {
          name: "Lentekhi",
          text: "The first town on the far side and the first place to buy fuel.",
        },
      ],
      drives: [
        { from: "Ushguli", to: "Lentekhi", km: 73, minutes: 120 },
        { from: "Lentekhi", to: "Kutaisi", km: 90, minutes: 120 },
      ],
      refs: ["wl-zagari", "wl-kutaisi", "wl-tbilisi", "wl-itinerary"],
    },
  ],
  season: {
    best: [6, 7, 8, 9],
    closed: [],
    text: "June to September suits this route. The Koruldi lakes are normally clear of snow from early June to late October, and the safest time for the Zagari Pass is mid-July to the end of September. In 2026 the pass opened in early June and the first real snow fell near it on 2 October. In winter Mestia can usually still be reached by the Zugdidi road, but the high walks and the pass are out, and the road to Ushguli was shut by avalanche risk or rockfall in February, March and April 2026.",
    refs: ["ct-dayhikes", "wl-zagari", "wl-tbilisi", "ttw-access"],
  },
  transport: [
    {
      mode: "train",
      text: "One useful train a day: Tbilisi 8:15, Zugdidi about 13:36. Georgian Railway sells tickets up to 20 days ahead. Going back, it leaves Zugdidi at about 17:50 and reaches Tbilisi after 23:00. In winter it can take up to 45 minutes longer and the return leaves a little earlier, so check first.",
      refs: ["wl-train"],
    },
    {
      mode: "minibus",
      text: "Direct vans run from Tbilisi at 7:00 and from Kutaisi from early morning. Come an hour early, more in summer, and bring cash. A bookable shared transfer also runs from Kutaisi and its airport daily from May to October.",
      refs: ["wl-tbilisi", "wl-kutaisi"],
    },
    {
      mode: "plane",
      text: "Vanilla Sky sells small-plane flights to Mestia from Natakhtari, north of Tbilisi, on several days a week, and from Kutaisi once or twice a week in season. The pilot must be able to see, so the decision comes about an hour before take-off and late cancellations are common. The limit is 15 kg, hand luggage included.",
      refs: ["wl-tbilisi", "wl-kutaisi", "madloba-flights", "ttw-access"],
    },
    {
      mode: "car",
      text: "The Zugdidi to Mestia road is sealed, but snow, heavy rain or landslides can shut it for a time. Winter tyres are compulsory from December to March. Avoid driving it after dark. You do not need a 4x4 for Ushguli or the Zagari Pass, though good clearance helps. Some rental firms still ban both roads, so read the contract.",
      refs: ["wl-tbilisi", "wl-zagari"],
    },
    {
      mode: "driver",
      text: "Useful for the trailheads, the Koruldi track and Ushguli. Ushguli drivers ask 40 to 60 GEL a seat for a shared ride to Mestia. Agree the price and the waiting time before you set off.",
      refs: ["ct-trek", "wl-kutaisi", "wl-itinerary"],
    },
  ],
  costs: [
    {
      what: "Train, Tbilisi to Zugdidi, second class",
      price: "16 GEL",
      refs: ["wl-train"],
    },
    {
      what: "Minibus, Zugdidi to Mestia",
      price: "40 GEL",
      refs: ["wl-tbilisi"],
    },
    {
      what: "Direct minibus, Tbilisi to Mestia",
      price: "60 GEL",
      refs: ["wl-tbilisi"],
    },
    {
      what: "Direct minibus, Kutaisi to Mestia",
      price: "50 GEL",
      refs: ["wl-kutaisi"],
    },
    {
      what: "Flight, Natakhtari to Mestia, one way",
      price: "from 90 GEL",
      refs: ["wl-tbilisi"],
    },
    {
      what: "4x4 to the Koruldi lakes, per seat or per car",
      price: "80 or 350 GEL",
      refs: ["wl-itinerary"],
    },
    {
      what: "Shared taxi, Ushguli to Mestia, per person",
      price: "40 to 60 GEL",
      refs: ["ct-trek", "wl-kutaisi"],
    },
  ],
  tips: [
    {
      text: "Do not put a flight from Mestia on the day before your flight home. If the cloud is down it will not go, and the road to Tbilisi takes eight to ten hours.",
      refs: ["wl-tbilisi"],
    },
    {
      text: "Do not count on the Hatsvali cable car. In 2025 it ran from 15 June to 21 September, and in 2026 only from 8 August to 20 October.",
      refs: ["wl-itinerary"],
    },
    {
      text: "Check the road before you go to Ushguli, in summer too. In July and August 2026 flooding and landslides near the Sakdari bridge stopped traffic for a time, and larger passenger vehicles were kept off part of the road for longer. The Roads Department hotline is +995 322 31 30 76.",
      refs: ["ttw-access", "wl-tbilisi"],
    },
    {
      text: "Keep a spare day if you can. Both the Koruldi lakes and the flight need clear weather, and one wet day is enough to lose either.",
      refs: ["wl-tbilisi", "tct-dayhikes"],
    },
    {
      text: "Carry proof of travel insurance. Since 1 January 2026 foreign visitors, with some exceptions, must have health and accident cover of at least 30,000 GEL for the whole stay.",
      refs: ["ttw-access"],
    },
  ],
  questions: [
    {
      q: "Can you walk from Mestia to Ushguli instead?",
      a: "Yes. The usual walk is four days and about 57 km, with nights in Zhabeshi, Adishi and Iprali and some 3,100 m of climbing in all. Strong walkers with a tent do it in three. The season is early June to late October. About 450 GEL is the least to expect for three nights with half board, the river crossing, snacks and a shared taxi back, so carry a good deal more in cash.",
      refs: ["ct-trek"],
    },
    {
      q: "What is the hardest part of the Mestia to Ushguli walk?",
      a: "The third day, from Adishi to Iprali. It is almost 19 km, fords the freezing Adishchala river and then climbs to the Chkhunderi pass at 2,655 m. Cross in the morning, because melting ice raises the water later in the day. In high season local people take walkers over on horseback for 20 GEL or more. Take the horse if you have any doubt.",
      refs: ["ct-trek"],
    },
    {
      q: "Do you need a 4x4 to reach Ushguli?",
      a: "No. The road from Mestia has been sealed since 2024, and ordinary cars drive it. A car with good clearance is more comfortable if you carry on over the Zagari Pass, where there are still short rough stretches. The Koruldi track is another matter: leave that to a local driver.",
      refs: ["wl-zagari", "wl-itinerary"],
    },
    {
      q: "Is Ushguli worth a night, or is a day trip enough?",
      a: "At 60 to 90 minutes each way, a day trip from Mestia is easy. Stay the night if you have a car or are leaving over the Zagari Pass. Go for the day if you need the 8:00 minibus from Mestia the next morning.",
      refs: ["wl-zagari", "wl-tbilisi"],
    },
    {
      q: "Can you visit Svaneti in winter?",
      a: "You can reach Mestia, but it is a different trip. The Zagari Pass is shut, the Koruldi lakes are under snow and flights are fewer. Avalanche risk can close the road to Ushguli without much notice, as it did in February 2026. Drivers must have winter tyres.",
      refs: ["wl-zagari", "wl-tbilisi", "ct-dayhikes", "ttw-access"],
    },
  ],
  sources: [
    {
      id: "wl-tbilisi",
      title: "Wander-Lush: Tbilisi to Mestia (updated September 2026)",
      url: "https://wander-lush.org/tbilisi-to-svaneti-how-to-get-to-mestia/",
    },
    {
      id: "wl-kutaisi",
      title: "Wander-Lush: Kutaisi to Mestia (updated October 2026)",
      url: "https://wander-lush.org/kutaisi-to-mestia-transport/",
    },
    {
      id: "wl-train",
      title: "Wander-Lush: Tbilisi to Zugdidi train (updated August 2026)",
      url: "https://wander-lush.org/tbilisi-to-zugdidi-train/",
    },
    {
      id: "wl-zagari",
      title: "Wander-Lush: driving the Zagari Pass (updated October 2026)",
      url: "https://wander-lush.org/ushguli-to-kutaisi-zagari-pass/",
    },
    {
      id: "wl-itinerary",
      title: "Wander-Lush: Svaneti itinerary (updated October 2026)",
      url: "https://wander-lush.org/things-to-do-in-svaneti-itinerary/",
    },
    {
      id: "ct-trek",
      title: "Caucasus Trekking: Mestia to Ushguli",
      url: "https://caucasus-trekking.com/treks/trek-mestia-to-ushguli",
    },
    {
      id: "ct-dayhikes",
      title: "Caucasus Trekking: best day hikes around Mestia",
      url: "https://caucasus-trekking.com/regions/svaneti/best-day-hikes-around-mestia",
    },
    {
      id: "ct-koruldi",
      title: "Caucasus Trekking: hike to the Koruldi lakes",
      url: "https://caucasus-trekking.com/treks/hike-to-koruldi-lakes",
    },
    {
      id: "tct-dayhikes",
      title: "Transcaucasian Trail: day hikes from Mestia",
      url: "https://transcaucasiantrail.org/en/day-hikes-from-mestia",
    },
    {
      id: "gt-museum",
      title: "Georgia.travel: Svaneti Museum of History and Ethnography",
      url: "https://georgia.travel/svaneti-museum-of-history-and-ethnography",
    },
    {
      id: "madloba-museum",
      title: "Madloba: Svaneti museum listing (updated December 2026)",
      url: "https://madloba.info/en/mestia/kuda-poiti/muzei-istorii-i-etnografii/",
    },
    {
      id: "madloba-flights",
      title: "Madloba: domestic flights in Georgia (checked November 2026)",
      url: "https://madloba.info/en/faq/intercity-transport/domestic-flights-in-georgia-mestia-ambrolauri/",
    },
    {
      id: "ttw-access",
      title: "Travel and Tour World: access to Svaneti (September 2026)",
      url: "https://www.travelandtourworld.com/news/article/o0q2doz842rq/",
    },
  ],
  checkedOn: "2026-12-27",
  ask: "Five days in Upper Svaneti: getting to Mestia from Tbilisi, the Chalaadi glacier, the Koruldi lakes and a night in Ushguli.",
};
