# Data register

Original inventory dated 2026-12-31 UTC. Confidence refers to the stated use.

|Source|Use and confidence|Rights|
|---|---|---|
|[Official tour](https://virtualtour.silveroakuni.ac.in/) and [English labels](https://virtualtour.silveroakuni.ac.in/locale/en.txt?v=1745576590946)|High for 78 named starting views, including Main Gate, Blocks A–E, labs, library, sport and facilities. Main Gate and Block E visually checked. No survey coordinates inferred.|Live university iframe and links only.|
|[University](https://silveroakuni.ac.in/), [contact](https://silveroakuni.ac.in/contact), [prospectus](https://sapiou.silveroakuni.ac.in/colleges/common/pdfs/Prospectus_sou.pdf)|High for published colleges, address and institutional phone. The official directions link informed the approximate Gota search centre. It is not the gate location.|Public facts and links. No map tiles or imagery copied.|
|[Facilities](https://silveroakuni.ac.in/infrastructure), [library](https://silveroakuni.ac.in/library), [gallery](https://silveroakuni.ac.in/galleries), [reels](https://silveroakuni.ac.in/reels)|High for published services. Items link to sources. No room placement evidence.|University copyright, links only.|
|[OSM map API](https://api.openstreetmap.org/api/0.6/map.json?bbox=72.5326,23.0883,72.5366,23.0923) and [Overpass](https://overpass-api.de/)|Moderate for roads. 11 ways tagged highway, three private excluded. No campus buildings returned by area building query.|© OpenStreetMap contributors, ODbL 1.0.|
|[Overture Buildings](https://docs.overturemaps.org/guides/buildings/), release 2026-12-16.0|171 machine-detected polygons intersect the study box. Moderate to low positional confidence. No verified names or heights. Includes neighbours. Each feature retains ID and primary dataset.|ODbL, Google Open Buildings and Microsoft Global ML Building Footprints.|
|[LJ Campus](https://ljcampus.vishvam.me/)|Interaction reference only. Observed disclaimer and entry menu. No geographic or performance claims derived.|No code, media or designs imported.|

The study window is not a campus boundary. Blank areas may indicate missing data. No Google Earth imagery, restricted plans, student records or user positions were imported.

## Visual reference notes

The official tour was opened through its public UI. The production bundle contains original geometry and links to the hosted viewer. Every individual scene source link is built by appending #media-name= and the URL-encoded name from src/directory.ts to the official tour URL.

|Observed source views|Visible cues used|Limits|
|---|---|---|
|Main Gate, Main Gate - Temple, Centre point connecting|Salmon piers, pale lettered lintel, side sign, paving, green awnings and planted wall|No measurement or gate position inferred|
|Central Area/Block E, Silver Oak, Blocks A, B, C and D|Recessed windows, pale frames, entrance steps, potted plants, glass doors, aircraft display and connections visible in navigation|Selected facade details only. No survey or verified floor counts|
|Canteen, Library, Conference Room, Moot Court, auditoriums|Canopy, kiosks, stacks, blue chairs, conference furniture and stage|Common visual templates with different fittings|
|Aviation, computer, design, nursing and science rooms|Aircraft, display stands, workstations, benches, seating and shelving|Decorative objects only. No equipment specifications or operating procedures|
|Admissions, administration, hostel, clinic, studios and wellness|Reception desks, seating, colour schemes, furniture and finishes|No private plans or accurate interior layouts|
|Sports views|Court finishes, pool lane marks, cricket enclosure and tree cover|Separate visual studies. No claim about real adjacency|

Confidence is moderate for visible object types and colour families. Confidence is low for relative geometry. The walkthrough uses these observations for design only. Two aerial/video entries are represented by the shared orbit view. The official tour remains the authoritative visual reference.

## Supplied reference pack

[Pack notes](Silver-Oak-3D-Sources/DATA.md) and [link index](Silver-Oak-3D-Sources/sources.json) identify the source of each layer. The 77 still views in tour.json and tour.csv omit the video slot. The 152 hotspots describe menu jumps. The original directory retains all 78 entries. The official player was checked at indices 1, 78, 68, 69, 2, 3, 5, 4, 6, 58, 67, 20, 7, 15, 19 and 61. The drone introduction has extreme perspective distortion. The gate placement and parcel assignments remain estimates. LJ Campus reached the disclaimer, with unreliable rendering after dismissal. No camera or performance match was verified.

The [reels](https://silveroakuni.ac.in/reels) and ten linked video samples supplied secondary context for the approaches, E Block, reception, auditorium, cafeteria, campus life, sports, library, Ignite and housing. Room colour and material choices prioritize the tour. The [construction page](https://rkbuildcon.org/projects/silver-oak-university) and [prospectus](https://sapiou.silveroakuni.ac.in/colleges/common/pdfs/Prospectus_sou.pdf) are context only.

The six published location records use [IGNITE](https://ignite.silveroakuni.ac.in/index.php/contact), [health](https://silveroakuni.ac.in/health-care-services), [placements](https://silveroakuni.ac.in/overview-placement), [design](https://soid.silveroakuni.ac.in/contact-us), [business](https://soibm.silveroakuni.ac.in/contact-us) and [aviation](https://socat.silveroakuni.ac.in/contact-us). EA and EB remain labels. Geometry and floor counts are estimates. The [library page](https://silveroakuni.ac.in/library) and tour differ, so libraryFloor defaults to null.

The supplied local layer has 114 Microsoft candidates and 15 OpenStreetMap line features, including private roads. Its projection already uses metres. ms-000, ms-043, ms-057, ms-059, ms-068, ms-099 and ms-110 are marked for review and omitted from the 3D context.

## Floor guides and facts, checked 2027-01-01

[data/university.json](data/university.json) stores paraphrased facts with a source key for each entry.

|Source|Used for|
|---|---|
|[Official tour](https://virtualtour.silveroakuni.ac.in/)|Floor directory boards for Blocks A, C and D, floor numbers in scene captions, appearance|
|[NAAC Self Study Report](https://sapiouved.silveroakuni.ac.in/Naac-next/IQAC/SSR.pdf)|Campus area, classrooms, library and facility figures|
|[About](https://silveroakuni.ac.in/about), [library](https://silveroakuni.ac.in/library), [healthcare](https://silveroakuni.ac.in/health-care-services), [hostel](https://silveroakuni.ac.in/accomodation), [placement](https://silveroakuni.ac.in/overview-placement), [contact](https://silveroakuni.ac.in/contact)|Services and accreditation|
|[IGNITE](https://ignite.silveroakuni.ac.in/index.php/contact), [Aviation](https://socat.silveroakuni.ac.in/contact-us)|Room numbers|

The sources conflict on these points:

- **Library:** the tour caption places it on floor 10 of Block E. The library page lists Blocks F and B, floors 1 to 3.
- **Aircraft:** the tour calls it a Learjet 25D. The NAAC report says Learjet 24.
- **Training and placement:** the website gives EB-6. The Block C board lists it on the ground floor.
- **Founding:** the NAAC report gives 2019. Wording on the website cites a 2009 Act.

Block positions were matched to Microsoft footprints ms-000, ms-020, ms-099, ms-103 and ms-110 using tour sightlines and links. No published campus plan confirms the match.

## Slope and steps, checked 2027-01-02

The tour view "Centre point connecting" shows the road rising on the left from the junction to Block E and the aircraft, with a white retaining wall on the right and a footpath with a tactile strip on the left. "Central Area/Block E" shows the terraced steps and shade canopy beside Block D. Heights and gradients are estimates. Room finishes follow the tour views of the library, classrooms, labs, hostel, auditorium, moot court, clinic and admission cell.
