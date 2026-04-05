export interface PujaTiming {
  name: string;
  timeStr: string; // e.g. "6:00 AM"
  duration: string;
  type: "Public" | "Restricted";
  startHour24: number;
  startMinute: number;
  endHour24: number;
  endMinute: number;
}

export interface PujaCatalogueItem {
  id: string;
  name: string;
  description: string;
  price: number;
  durationStr: string;
  maxDevotees: number | string;
  bookingPrior: string;
  items?: string;
  type?: string; 
}

export interface Priest {
  id: string;
  name: string;
  specialization: string;
  stream: string;
  languages: string[];
  experience: number;
  bio: string;
  phone?: string;
  email?: string;
}

export interface Temple {
  id: string;
  name: string;
  localName?: string;
  location: string;
  imageUrl?: string;
  deity: string;
  founded: string;
  tradition: string;
  languages: string[];
  recognition?: string;
  history: string[];
  architecture: string;
  festivals: string;
  timings: PujaTiming[];
  catalogue: PujaCatalogueItem[];
  priests: Priest[];
  facilities: string[];
}

export const temples: Temple[] = [
  {
    id: "TMPL001",
    name: "Ucchi Pillayar Temple (Rockfort Ganesha Temple)",
    localName: "உச்சி பிள்ளையார் கோவில்",
    location: "Rock Fort Hill, Tiruchirappalli (Trichy), Tamil Nadu — 83 metres above ground level",
    imageUrl: "/temples/UcchiPillayarTemple.png",
    deity: 'Lord Vinayagar (Ganesha) — Ucchi Pillayar ("Ganesha at the top")',
    founded: "Estimated 7th century AD; rock-cut cave sections attributed to the Pallava dynasty; later expansions by the Nayak rulers (16th–17th century)",
    tradition: "Shaiva Agama — Dravidian Saiva tradition",
    languages: ["Tamil", "Sanskrit"],
    recognition: "Protected monument under Archaeological Survey of India",
    history: [
      "Perched dramatically atop a 83-metre monolithic rock that rises almost vertically from the heart of Trichy city, the Ucchi Pillayar Temple is one of Tamil Nadu's most visually arresting pilgrimage sites. The rock itself — geologically among the oldest in the world, estimated at 3.8 billion years old — was first carved into a place of worship during the Pallava period, when cave shrines were hewn directly into the granite face. The Pallavas, who were prolific temple builders across peninsular India, recognized the spiritual potency of elevated natural formations and established the earliest sanctuaries here around the 6th–7th century CE.",
      "The Nayak rulers of Madurai and Thanjavur significantly expanded the temple complex between the 16th and 17th centuries, adding the climbing stairway of 344 steps cut into the rock face, the mandapam (pillared hall) near the summit, and the ornate gopuram at the base. The temple became a critical part of the Rockfort complex, which also houses the Thayumanaswami Shiva temple at a mid-level — making a darshan of both temples a single spiritual circuit that devotees have walked for centuries.",
      "According to Puranic tradition, the Mahabharata hero Vibishana was carrying the Ranganathaswamy idol from Vaikuntam to Lanka when Lord Ganesha, disguised as a young boy, tricked him into placing the idol on the ground at what is now Srirangam — just 3 km from Rockfort. The same Ganesha then flew to the top of this very rock, and it is in his honour that the Ucchi Pillayar temple was established. The idol enshrined here is said to be a swayambhu murti — self-manifested, not crafted by human hands — lending it extraordinary sanctity.",
      "The temple underwent major renovations during the British colonial period and again post-Independence under the Hindu Religious and Charitable Endowments Department (HR&CE) of Tamil Nadu. Today it draws over 3,000 devotees daily and swells to over 50,000 during Vinayaka Chaturthi. The panoramic view of the Kaveri river, the golden vimana of Srirangam temple in the distance, and the sprawling city of Trichy from the summit make the climb deeply rewarding beyond its spiritual dimension."
    ],
    architecture: "Dravidian rock-cut architecture; granite monolith; Pallava cave shrine base with Nayak-period superstructure; small but intricately carved sanctum; 344 steps cut directly into rock; single-tower gopuram at base entry",
    festivals: "Vinayaka Chaturthi (massive 10-day celebration), Tamil New Year Darshan, Karthigai Deepam",
    timings: [
      { name: "Thiruvanandal (Opening Aarti)", timeStr: "6:00 AM", duration: "20 min", type: "Public", startHour24: 6, startMinute: 0, endHour24: 6, endMinute: 20 },
      { name: "Kalasanthi Puja", timeStr: "8:00 AM", duration: "45 min", type: "Public", startHour24: 8, startMinute: 0, endHour24: 8, endMinute: 45 },
      { name: "Uchikala Puja (Noon)", timeStr: "12:00 PM", duration: "30 min", type: "Public", startHour24: 12, startMinute: 0, endHour24: 12, endMinute: 30 },
      { name: "Sayarakshai Puja", timeStr: "6:00 PM", duration: "45 min", type: "Public", startHour24: 18, startMinute: 0, endHour24: 18, endMinute: 45 },
      { name: "Ardha Jamam (Night closing)", timeStr: "8:30 PM", duration: "20 min", type: "Restricted", startHour24: 20, startMinute: 30, endHour24: 20, endMinute: 50 },
    ],
    catalogue: [
      { id: "p1", name: "Vinayaka Abhishekam", description: "Ritual bathing of the deity with panchamritam (milk, curd, honey, ghee, sugar)", price: 750, durationStr: "40 min", maxDevotees: 6, bookingPrior: "2 days prior", items: "Panchamritam, flowers, coconut, camphor" },
      { id: "p2", name: "Sahasranama Archana", description: "1008-name recitation with flowers offered at each name", price: 500, durationStr: "1 hr", maxDevotees: 10, bookingPrior: "1 day prior" },
      { id: "p3", name: "Ganapati Homam", description: "Fire ritual invoking Ganesha's blessings for new beginnings, business, education", price: 2500, durationStr: "1.5 hrs", maxDevotees: 15, bookingPrior: "3 days prior", items: "Ghee, sesame, modak, durva grass" },
      { id: "p4", name: "Angapradakshinam (Special)", description: "Devotee rolls around the sanctum as a vow fulfilment puja; priest performs accompanying prayers", price: 1200, durationStr: "45 min", maxDevotees: 1, bookingPrior: "On request" },
      { id: "p5", name: "Modaka Naivedyam", description: "Offering of 108 modaks (sweet dumplings) prepared fresh at temple kitchen", price: 900, durationStr: "30 min", maxDevotees: 4, bookingPrior: "On request" }
    ],
    priests: [
      { id: "pr1", name: "Pt. Murugesan Aiyar", specialization: "Vinayaka Agama & Saiva Siddhanta", stream: "Krishna Yajur Veda", languages: ["Tamil", "Sanskrit"], experience: 24, bio: "Third-generation temple priest born into the Gurukkal tradition of Trichy. Trained under his grandfather at Thayumanaswami temple before moving to Ucchi Pillayar. Known for his precise pronunciation of Tamil Tevaram hymns during Abhishekam. Conducts monthly Sankatahara Chaturthi pujas with exceptional fidelity to the Agamic texts.", phone: "+91 98451 22334", email: "murugesan.aiyar@temple.net" },
      { id: "pr2", name: "Pt. Selvaraj Gurukkal", specialization: "Pancha Devata Puja, Homam rituals", stream: "Sama Veda", languages: ["Tamil", "Telugu", "Sanskrit"], experience: 17, bio: "Specializes in large-scale fire rituals and has officiated Ganapati Homams for over 200 families. Known for meticulous preparation of the sacred fire pit according to Agamic measurements. Offers guidance in Tamil for devotees unfamiliar with ritual protocol.", phone: "+91 94440 11223", email: "selvaraj.g@temple.net" },
      { id: "pr3", name: "Pt. Annamalai Dikshitar", specialization: "Jyotish, Nakshatra-based puja allocation", stream: "Atharva Veda", languages: ["Tamil", "Sanskrit", "English"], experience: 11, bio: "The youngest of the temple's regular priests and the only one fluent in English. Handles bookings, customer requirement interpretation (gotra, nakshatra, sankalp), and digital order coordination for the temple's online puja service. Trained at the Kanchipuram Vedic school.", phone: "+91 91760 33445", email: "annamalai.d@temple.net" }
    ],
    facilities: ["Prasad counter", "344-step stairway (no elevator)", "Wheelchair access limited to base shrine", "CCTV-monitored premises", "HR&CE managed donation counter", "Free drinking water kiosk"]
  },
  {
    id: "TMPL002",
    name: "Bhimashankar Temple",
    location: "Bhimashankar village, Khed Taluka, Pune district, Maharashtra — situated at 3,250 ft in the Sahyadri range inside the Bhimashankar Wildlife Sanctuary",
    imageUrl: "/temples/BhimaShankar.png",
    deity: "Lord Bhimashankar — one of the 12 Jyotirlingas of India",
    founded: "Core shrine believed to be 13th century; present Nagara-style temple built under Peshwa Nana Phadnavis in the 18th century (circa 1790s)",
    tradition: "Shaiva — Jyotirlinga tradition (Shiva as effulgent pillar of cosmic light)",
    languages: ["Marathi", "Sanskrit"],
    recognition: "One of the 12 sacred Jyotirlingas; surrounded by a protected biodiversity hotspot; also home to the endangered Giant Indian Squirrel (Maharashtra's state animal)",
    history: [
      "Nestled deep in the folds of the Western Ghats, more than 100 km from Pune, Bhimashankar is one of India's most spiritually charged and ecologically stunning pilgrimage destinations. The temple sits at the origin of the Bhima river — one of the major tributaries of the Krishna — and the sound of the river's source waters rushing alongside the temple complex creates an atmosphere unlike any other Jyotirlinga. The mist that rolls in from the surrounding forest, the calls of hornbills and giant squirrels, and the ancient stone temple emerging through dense canopy make Bhimashankar feel like a sacred world entirely apart from modern India.",
      "The Puranic origin of this Jyotirlinga is traced to the Shiva Purana's account of the demon Bhima (son of Kumbhakarna), who performed severe penance here to gain power to defeat the gods. When Lord Shiva appeared and slew the demon, the sweat from Shiva's body formed the Bhima river, and the divine light that manifested here crystallized as the Bhimashankar Jyotirlinga. Devotees believe that a single darshan of this Jyotirlinga dissolves a lifetime of sins and grants moksha.",
      "The current temple structure was built in the Nagara architectural style — notably different from the Dravidian gopuram style of South India — with a shikhara (spire) rising above the sanctum that shows clear influence of the Hemadpanthi style developed under the Yadava dynasty of Devagiri. Nana Phadnavis, the celebrated Peshwa statesman and administrator, funded a major reconstruction and beautification of the temple in the late 18th century, adding the ornate Sabha Mandap with its carved wooden columns and the deepmala (lamp tower) in the courtyard.",
      "The temple's journey through history has not been without hardship — it faced raids and damage during the medieval period and was largely neglected under certain colonial administrations. It was reclaimed and restored multiple times by local devotee communities and the Peshwa court. Today it is managed by the Maharashtra government under a dedicated trust, draws nearly 2,000 pilgrims on regular days and up to 30,000 on Mahashivratri, and is considered one of the most \"unspoilt\" Jyotirlingas in terms of its natural surroundings. The 3.5 km forest trek from the bus point to the temple — lined with massive old-growth trees — is itself considered a form of tapasya (spiritual austerity) by seasoned pilgrims."
    ],
    architecture: "Nagara (North Indian) style with Hemadpanthi influence; carved black basalt shikhara; Peshwa-era wooden Sabha Mandap; courtyard deepmala; river-facing prakara (boundary wall); steps leading down to the Bhima river kund for ritual bathing",
    festivals: "Mahashivratri (30,000+ pilgrims, overnight puja vigil), Shravan Somvar (every Monday in July–August draws massive crowds), Tripuri Poornima, Kartik Poornima",
    timings: [
      { name: "Kakad Aarti (Pre-dawn)", timeStr: "4:30 AM", duration: "30 min", type: "Public", startHour24: 4, startMinute: 30, endHour24: 5, endMinute: 0 },
      { name: "Abhishek Puja (Morning)", timeStr: "6:00 AM", duration: "1 hr", type: "Public", startHour24: 6, startMinute: 0, endHour24: 7, endMinute: 0 },
      { name: "Madhyana Maha Puja (Noon)", timeStr: "12:00 PM", duration: "45 min", type: "Public", startHour24: 12, startMinute: 0, endHour24: 12, endMinute: 45 },
      { name: "Dhupa Aarti (Evening)", timeStr: "7:30 PM", duration: "30 min", type: "Public", startHour24: 19, startMinute: 30, endHour24: 20, endMinute: 0 },
      { name: "Shej Aarti (Night)", timeStr: "9:30 PM", duration: "20 min", type: "Restricted", startHour24: 21, startMinute: 30, endHour24: 21, endMinute: 50 },
    ],
    catalogue: [
      { id: "p1", name: "Rudrabhishek", description: "Full Vedic bathing of the Jyotirlinga with 11 sacred substances chanted through Rudrashtadhyayi", price: 1500, durationStr: "1 hr", maxDevotees: 8, bookingPrior: "3 days prior", items: "Milk, bilva leaves, bhasma, honey, rose water" },
      { id: "p2", name: "Laghu Rudra", description: "11 cycles of Namakam-Chamakam recitation with Abhishek at each cycle", price: 6000, durationStr: "2.5 hrs", maxDevotees: 12, bookingPrior: "5 days prior" },
      { id: "p3", name: "Maha Mrityunjaya Jaap", description: "1,25,000 recitations of the Maha Mrityunjaya mantra conducted over 3 days for health, longevity, recovery from illness", price: 15000, durationStr: "3-day ritual", maxDevotees: 6, bookingPrior: "7 days prior" },
      { id: "p4", name: "Panchopchar Puja", description: "Simple 5-step puja with gandha, pushpa, dhoop, deep, naivedya; ideal for first-time visitors", price: 300, durationStr: "20 min", maxDevotees: 15, bookingPrior: "On site" },
      { id: "p5", name: "Shravan Somvar Special Abhishek", description: "Exclusive slot on Monday mornings during Shravan month; extremely high demand", price: 2500, durationStr: "45 min", maxDevotees: 4, bookingPrior: "10 days prior" },
      { id: "p6", name: "Pitru Tarpan at Bhima Kund", description: "Ancestral offering ritual performed at the sacred river kund below the temple", price: 1800, durationStr: "1 hr", maxDevotees: 6, bookingPrior: "On request" },
    ],
    priests: [
      { id: "pr1", name: "Pt. Vishwanath Kulkarni", specialization: "Jyotilinga Abhishek, Rudra Patha", stream: "Shukla Yajur Veda", languages: ["Marathi", "Hindi", "Sanskrit"], experience: 31, bio: "Chief pujari of Bhimashankar for over three decades. Born in a family of hereditary priests who have served this temple for five generations. Has performed over 4,000 Rudrabhishek rituals and is the temple's foremost authority on the correct Agamic protocol for Jyotirlinga worship. Trains junior priests personally and has authored a Marathi-language guide to Bhimashankar puja vidhi distributed free to pilgrims.", phone: "+91 99220 55667", email: "vishwa.kulk@jyotirlinga.org" },
      { id: "pr2", name: "Pt. Raghavendra Joshi", specialization: "Homam, Yajna, Vedic fire rituals", stream: "Rig Veda", languages: ["Marathi", "Sanskrit", "Hindi"], experience: 22, bio: "Renowned across the Pune region for conducting Laghu Rudra and Ati Rudra yajnas. Has officiated at the Mahashivratri overnight vigil for 18 consecutive years without interruption. Memorized the complete Yajur Veda Samhita and can recite it continuously for 6 hours. Currently training two disciples in the Jyotirlinga puja tradition.", phone: "+91 97300 44556", email: "raghu.joshi@jyotirlinga.org" },
      { id: "pr3", name: "Pt. Omkar Deshpande", specialization: "Pitru Karma, Tarpan, Shraddha rituals", stream: "Krishna Yajur Veda", languages: ["Marathi", "Hindi", "English", "Sanskrit"], experience: 13, bio: "Handles all ancestral rituals performed at the Bhima Kund. Has assisted in hundreds of Pitru Tarpan ceremonies and is highly regarded for his sensitivity in guiding grieving families through ritual protocol. Also coordinates digital bookings and customer sankalp (intention-setting) documentation for online orders.", phone: "+91 98811 77889", email: "omkar.deshpande@jyotirlinga.org" }
    ],
    facilities: ["Government-run dharamshala (limited capacity, pre-booking essential)", "Prasad counter", "Forest trek trail", "River kund for ritual bath", "Basic food stalls outside complex", "No direct road access — 3.5 km trek from parking", "Mobile network available at summit"]
  },
  {
    id: "TMPL003",
    name: "Shri Kamlamba Devi Temple (Kamalaja Mata Mandir)",
    location: "Karad, Satara District, Maharashtra — at the confluence of Krishna and Koyna rivers (Preeti Sangam)",
    imageUrl: "/temples/KalambaDevi.png",
    deity: "Goddess Kamlamba (also called Kamalaja) — a manifestation of Adi Shakti; one of the Sade Teen Shakti Peethas of Maharashtra",
    founded: "Core shrine estimated 10th–11th century CE; expansion by the Shilahara dynasty; significant reconstruction during the Maratha period under Chhatrapati Shivaji Maharaj's descendants",
    tradition: "Shakta — Sri Vidya tradition; part of the Sade Teen Shakti Peethas (three-and-a-half power seats of Maharashtra, the half-seat being Karad itself)",
    languages: ["Marathi", "Sanskrit"],
    recognition: "One of Maharashtra's Sade Teen Shakti Peethas — a distinction shared only with Kolhapur Mahalakshmi, Tuljapur Tuljabhavani, and Mahur Renukamata. The \"half Peeth\" status of Karad makes it theologically unique and deeply revered.",
    history: [
      "Karad, a city nestled at the sacred Preeti Sangam — the confluence of the Krishna and Koyna rivers — has been a site of spiritual and political importance since at least the early medieval period. The Shilahara dynasty, who controlled much of coastal Maharashtra between the 9th and 13th centuries, are believed to have established or significantly expanded the original Kamlamba shrine, recognizing the Sangam as a place of extraordinary prana (vital energy). Ancient texts describe this confluence as a tirtha of the highest order — equivalent to Prayagraj in sanctity for the Deccan region — and the goddess Kamlamba as its eternal guardian.",
      "The name \"Kamlamba\" translates as \"one who is the support/pillar of the lotus\" — an epithet of Lakshmi-Shakti in her nurturing, sustaining form. Unlike the fierce manifestations of Shakti worshipped at some peethas, Kamlamba is venerated as a benevolent, boon-granting mother. Her idol, carved from black stone in the seated Lalitasana pose, is adorned with a lotus crown and holds lotus flowers in two of her four hands — a rare iconographic detail among Shakti shrines of Maharashtra.",
      "The Maratha period brought a wave of renewed devotion to this temple. Chhatrapati Shivaji Maharaj, whose empire rose from the Satara and Kolhapur regions, held the Sade Teen Shakti Peethas in great reverence and is said to have offered prayers at Kamlamba before several of his military campaigns in the Deccan. His successors formalized patronage of the temple through land grants (inam) and commissioned the construction of the stone mandap that still stands adjacent to the sanctum. The deepstambha (lamp pillar) in the temple courtyard, engraved with the royal Maratha seal, dates to this period.",
      "During the Peshwa era, Karad grew in administrative and commercial importance, and the temple benefited from increased patronage from traders and Brahmin households who settled in the region. The annual Navratri festival was formalized during this period into the elaborate nine-night celebration it remains today — with thousands of pilgrims arriving from across Satara, Sangli, Kolhapur, and Pune districts. In the colonial period, the temple's land endowments were partially disrupted, but the local community maintained continuity of worship through voluntary contributions. Post-Independence, it came under the Maharashtra state's Devasthan department, which carried out structural restoration in the 1970s and again in 2008. The temple's position at the Preeti Sangam means that ritual bathing at the confluence followed by darshan at Kamlamba is considered a complete spiritual act — purifying both body and soul."
    ],
    architecture: "Early Hemadpanthi base with Maratha-period stone mandap overlay; black basalt sanctum walls with carved panels depicting Ashta Matrikas (eight mother goddesses); Maratha-era deepstambha in courtyard; river ghat steps leading directly to the Sangam for ritual bath; open sabha mandap with wooden carved brackets",
    festivals: "Navratri (9-night festival, most significant — up to 1 lakh visitors over 9 days), Lalita Panchami (special Devi puja), Kojagiri Poornima, Makar Sankranti Sangam Snan",
    timings: [
      { name: "Kakad Aarti (Opening)", timeStr: "5:00 AM", duration: "30 min", type: "Public", startHour24: 5, startMinute: 0, endHour24: 5, endMinute: 30 },
      { name: "Shodashopachar Puja (Morning)", timeStr: "7:30 AM", duration: "1 hr", type: "Public", startHour24: 7, startMinute: 30, endHour24: 8, endMinute: 30 },
      { name: "Madhyana Mahanaivedya", timeStr: "12:30 PM", duration: "30 min", type: "Restricted", startHour24: 12, startMinute: 30, endHour24: 13, endMinute: 0 },
      { name: "Saptashati Path (Afternoon)", timeStr: "4:30 PM", duration: "1.5 hrs", type: "Public", startHour24: 16, startMinute: 30, endHour24: 18, endMinute: 0 },
      { name: "Dhupa Aarti (Evening)", timeStr: "7:00 PM", duration: "30 min", type: "Public", startHour24: 19, startMinute: 0, endHour24: 19, endMinute: 30 },
      { name: "Shej Aarti & Palana (Cradle ritual)", timeStr: "9:00 PM", duration: "20 min", type: "Restricted", startHour24: 21, startMinute: 0, endHour24: 21, endMinute: 20 },
    ],
    catalogue: [
      { id: "p1", name: "Kumkumarchana", description: "1,008 offerings of kumkum (vermillion) to the goddess with each name from Lalita Sahasranama", price: 700, durationStr: "45 min", maxDevotees: 10, bookingPrior: "1 day prior", items: "Kumkum, red flowers, betel leaves" },
      { id: "p2", name: "Saptashati Parayana", description: "Full recitation of the 700-verse Devi Mahatmya in Sanskrit over a single session", price: 3500, durationStr: "3 hrs", maxDevotees: 8, bookingPrior: "3 days prior" },
      { id: "p3", name: "Devi Mahabhishek", description: "Elaborate ritual bathing with 9 sacred substances (Navagraha abhishek combined with Shakti invocation)", price: 2200, durationStr: "1.5 hrs", maxDevotees: 10, bookingPrior: "2 days prior", items: "Turmeric water, rose water, milk, kumkum paste, honey, coconut milk, ghee, sugarcane juice, bhasma" },
      { id: "p4", name: "Navchandi Yajna", description: "Nine-day fire ritual with daily Saptashati recitation and Havan; conducted during Navratri or on request", price: 25000, durationStr: "9-day ritual", maxDevotees: "Families of up to 25", bookingPrior: "15 days prior" },
      { id: "p5", name: "Mangalsutra & Sovale Puja", description: "Married couples offer the wife's mangalsutra and husband's ritual cloth for a special longevity and marital harmony puja", price: 1100, durationStr: "40 min", maxDevotees: "Couples only", bookingPrior: "On request" },
      { id: "p6", name: "Sangam Snan + Devi Darshan Package", description: "Guided ritual bath at Preeti Sangam followed by priority darshan and Panchopchar Puja at sanctum", price: 850, durationStr: "1.5 hrs", maxDevotees: 6, bookingPrior: "On request" }
    ],
    priests: [
      { id: "pr1", name: "Pt. Dattatraya Apte", specialization: "Sri Vidya Tantra, Devi Upasana, Saptashati", stream: "Rig Veda (Shakha: Ashvalayana)", languages: ["Marathi", "Sanskrit", "Hindi"], experience: 28, bio: "The hereditary chief pujari of Kamlamba Devi temple, from a family that has served this peeth for seven generations. A scholar of the Devi Mahatmya with a published Marathi commentary on the Saptashati. Has trained under masters of the Sri Vidya tradition from both Kolhapur and Varanasi. Conducts Navratri pujas with extraordinary precision and is the definitive authority on the temple's ritual calendar.", phone: "+91 91680 88990", email: "apte.d@shaktipeeth.org" },
      { id: "pr2", name: "Pt. Sadanand Kulkarni", specialization: "Navchandi Yajna, Havan, Homam", stream: "Shukla Yajur Veda", languages: ["Marathi", "Sanskrit"], experience: 20, bio: "Specialist in large-scale fire rituals and yajna logistics. Has organized and officiated at Navchandi Yajnas for both the Navratri festival and private family bookings. Known for his deep knowledge of the correct Havishya (fire offerings) for each form of Devi and for his ability to lead teams of 4–6 priests through complex multi-day rituals without errors.", phone: "+91 94220 22110", email: "sadanand.k@shaktipeeth.org" },
      { id: "pr3", name: "Pt. Siddharth Jog", specialization: "Jyotish, Devi Nakshatra puja, customer sankalp", stream: "Krishna Yajur Veda", languages: ["Marathi", "Hindi", "English", "Sanskrit"], experience: 9, bio: "The youngest senior priest at Kamlamba. A trained Jyotisha (Vedic astrologer) who uses birth chart data (nakshatra, rashi, gotra) to customize puja vidhi for individual devotees — making him the primary point of contact for online bookings. Has developed a Marathi-language digital checklist for each puja offered at the temple, now used for all partner platform orders. Fluent in English, making him accessible to diaspora devotees worldwide.", phone: "+91 93250 66778", email: "sid.jog@shaktipeeth.org" }
    ],
    facilities: ["River ghat steps for Sangam snan", "Prasad counter (signature fresh coconut prasad)", "Community bhojanalay (free meals on festival days)", "Small parking area", "No dharamshala on-site but partner lodges within 500m", "Wheelchair accessible main mandap", "Live darshan streaming on festival days via temple YouTube channel"]
  }
];
