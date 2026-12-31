export const site = "https://silveroakuni.ac.in/",
  tour = "https://virtualtour.silveroakuni.ac.in/";
export const prospectus =
  "https://sapiou.silveroakuni.ac.in/colleges/common/pdfs/Prospectus_sou.pdf";
export const locations: Record<string, string> = {
  Campus:
    "Main Gate|Central Area/Block E|Block A|Block B|Block C - Enfield - Fronius - Food court connecting|Block D|Main Gate - Temple|Main Drone View|A Block Foyer|E-B Foyer 1|E-B Foyer 2|Centre point connecting|Silver Oak",
  Academics:
    "Aviation entrance|Mock Aircraft Inside (Aviation)|Institute of Design|Drone - Assembly Area|Drone Simulator Area & Offices|Derma clinic room inside|" +
    "Smart Classroom|Classroom|Airframe Lab (Aviation)|Jet Engine Lab (Aviation)|Mock Aircraft Classroom (Aviation)|Animation Lab|Computer Lab|Central Instrumentation Lab (Science)|Microbiotech Lab (Science)|Plant Tissue Culture Lab (Science)|Pharmacognosy Lab|Advance Nursing Lab (Nursing)|Foundation Studio (Design)|MAC Lab (Design)|PM & GC lab (Design)|Museum (Design)|Mushroom Cultivation and Research Lab|Anatomy Museum (Physiotherapy)|Posture Lab (Physiotherapy)|Human Anatomy and Physiology Lab|Industrial Pharmacy Lab|Psychology Lab|Hydroponics Lab|Derma Academy & Clinic|Moot Court",
  Offices:
    "Admission Cell 1.2|Admission Cell 1.3|Admission Cell 2.1|Admission Cell 2.2|Management Office 1|Admission Cell 1|Admission Cell 2|Management Offices",
  Resources:
    "Library 2|Aryabhata Auditorium|Conference Room|Drone Centre of Excellence|Fronius Innovation & Skill Centre|Ignite: Incubator & Co-Working Space|Library|Royal Enfield|Super Computer",
  Facilities:
    "OPD 2|Anushri Wellness Centre|E-Resource Studio|Canteen|Hostel Room (3 sharing)|Hostel Room (4 sharing)|EV Charging & Parking|Ignite Auditorium|Mess|OPD|Temple",
  Sports:
    "Basketball & Skating|Cricket|Swimming Pool|Pickleball|Table Tennis|Tennis",
};
const colleges =
  "College of Engineering and Technology|Aditya Silver Oak Institute of Technology|College of Computer Application|Institute of Design|College of Aviation Technology|College of Animation and Multimedia|Institute of Management|Commerce College|College of Humanities and Social Science|Institute of Science|Law College|Institute of Liberal & Professional Studies|College of Vocational Education|College of Nursing|College of Physiotherapy|College of Pharmacy|Institute of Pharmacy & Research|College of Allied and Health Care";
export const entries = [
  ...Object.entries(locations).flatMap(([category, list]) =>
    list.split("|").map((name) => ({
      name,
      category,
      url: tour,
      info: "Open the university’s 360° panorama for “" + name + "”.",
    })),
  ),
  ...colleges.split("|").map((c) => ({
    name: c.startsWith("Aditya") ? c : "Silver Oak " + c,
    category: "Colleges",
    info: "Listed under Colleges & Institutes on the university website. See the prospectus for academic programmes.",
    url: site,
  })),
  ...[
    [
      "Admissions",
      "For application enquiries, visit the admissions portal or call the campus on 079-35201300.",
      "https://admission.silveroakuni.ac.in/",
    ],
    [
      "Student portal",
      "Access university services with your student login.",
      "https://studentportal.silveroakuni.ac.in/",
    ],
    ["Student clubs", "Find student groups and activities.", "student-clubs"],
    [
      "Library services",
      "The library offers borrowing, reference assistance, catalogue searches, photocopying and printing.",
      "library",
    ],
    [
      "Placement",
      "Explore placement services and career support.",
      "overview-placement",
    ],
    [
      "Hostel",
      "See university accommodation and student housing details.",
      "accomodation",
    ],
    [
      "Health care",
      "Find university health care services.",
      "health-care-services",
    ],
    [
      "Academic prospectus",
      "Review programmes and colleges in the university brochure.",
      prospectus,
    ],
    [
      "Silver Oak University",
      "352/353, 370/371, Gota Gam, Ahmedabad, Gujarat 382481, India. Campus phone 079-35201300.",
      "contact",
    ],
  ].map(([name, info, url]) => ({
    name,
    info,
    url: url.startsWith("https") ? url : site + url,
    category: "Services",
  })),
];
export type Entry = (typeof entries)[number];
export function entry(name: string) {
  return entries.find((e) => e.name === name)!;
}

export const scenes = entries.filter((e) => e.url === tour);
export const sceneURL = (name: string) =>
  tour + "#media-name=" + encodeURIComponent(name);
