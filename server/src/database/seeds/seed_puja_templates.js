require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const pool = require('../../db/pool');

const pujaScripts = {
  "Satyanarayan Katha": {
    category: "Katha",
    default_duration_min: 90,
    sections: [
      {
        "id": "mod_1",
        "order": 1,
        "name": "Sankalp",
        "videoTitle": "Sankalp ka Video",
        "critical": true,
        "estimatedMinutes": 5,
        "recordingGuide": {
          "setup": "Haath mein jal lein, camera apne upar focus karein",
          "doThis": "Devotee ka naam, gotra, nakshatra bolein, phir sankalp mantra bolein, phir jal chhodein",
          "sayThis": "ओम विष्णवे नमः। [Devotee Name] [Gotra] gotrasya [Nakshatra] nakshatre... Satyanarayan Vrat Karishye।",
          "commonMistakes": "Gotra ya nakshatra bhoolna — dobara clearly bolein"
        },
        "verification": {
          "requiredPhrases": ["संकल्प", "गोत्र", "नक्षत्र", "सत्यनारायण", "ओम विष्णवे नमः"],
          "usesCustomerData": ["name", "gotra", "nakshatra"],
          "minimumDurationSeconds": 60
        }
      },
      {
        "id": "mod_2",
        "order": 2,
        "name": "Ganesh Puja",
        "videoTitle": "Ganesh Puja ka Video",
        "critical": true,
        "estimatedMinutes": 10,
        "recordingGuide": {
          "setup": "Ganesh ji ki murti ya photo saamne rakhein, modak aur durva tayaar rakhein",
          "doThis": "Pehle mantra bolein, phir modak aur durva arpan karein camera ke saamne",
          "sayThis": "ओम गं गणपतये नमः। वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ। निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥",
          "commonMistakes": "Offering camera mein nahi dikhna — haath aage rakhein"
        },
        "verification": {
          "requiredPhrases": ["गणपति", "ओम गं गणपतये नमः", "वक्रतुंड"],
          "minimumDurationSeconds": 120
        }
      },
      {
        "id": "mod_3",
        "order": 3,
        "name": "Kalash Sthapana",
        "videoTitle": "Kalash Sthapana ka Video",
        "critical": true,
        "estimatedMinutes": 10,
        "recordingGuide": {
          "setup": "Bhar hua kalash, aam ke patte, nariyal aur moli tayaar rakhein",
          "doThis": "Kalash camera ko dikhayein, phir haath rakhein aur mantra bolein",
          "sayThis": "ओम वरुणाय नमः। कलशस्य मुखे विष्णुः कण्ठे रुद्रः समाश्रितः।",
          "commonMistakes": "Kalash frame se bahar — poora kalash camera mein dikhna chahiye"
        },
        "verification": {
          "requiredPhrases": ["कलश", "वरुण", "ओम वरुणाय नमः"],
          "minimumDurationSeconds": 120
        }
      },
      {
        "id": "mod_4",
        "order": 4,
        "name": "Katha — Adhyay 1 to 5",
        "videoTitle": "Satyanarayan Katha ka Video",
        "critical": true,
        "estimatedMinutes": 45,
        "recordingGuide": {
          "setup": "Katha ki kitaab lekar baithein, camera stable rakhein",
          "doThis": "Paanchon adhyay ek hi video mein clearly padhein, beech mein rukein nahi",
          "sayThis": "Pehla Adhyay — Narada Vishnu Samvad... Doosra Adhyay — Sadhu Vanik... Teesra — Raja Chandrachud... Chautha — Lilavati Kalavati... Paanchva — Angadh Raja",
          "commonMistakes": "Awaaz dheemi hona — mic ya phone paas rakhein"
        },
        "verification": {
          "requiredPhrases": ["नारद", "विष्णु", "साधु", "वाणिज", "चंद्रचूड़", "लीलावती", "कलावती", "अंगद", "प्रसाद"],
          "minimumDurationSeconds": 1800
        }
      },
      {
        "id": "mod_5",
        "order": 5,
        "name": "Aarti",
        "videoTitle": "Aarti ka Video",
        "critical": true,
        "estimatedMinutes": 10,
        "recordingGuide": {
          "setup": "Ghee ka diya jalayein, thali mein rakhein",
          "doThis": "Diya ko murti ke saamne ghoomayein aur aarti gaayein ya bolein",
          "sayThis": "जय लक्ष्मी रमणा, स्वामी जय लक्ष्मी रमणा। सत्यनारायण स्वामी जन पातक हरणा। ओम जय लक्ष्मी रमणा॥",
          "commonMistakes": "Diya camera mein nahi dikhna — haath aur diya dono frame mein rakhein"
        },
        "verification": {
          "requiredPhrases": ["जय लक्ष्मी रमणा", "सत्यनारायण स्वामी", "ओम जय लक्ष्मी रमणा"],
          "minimumDurationSeconds": 300
        }
      },
      {
        "id": "mod_6",
        "order": 6,
        "name": "Prasad Vitaran",
        "videoTitle": "Prasad ka Video",
        "critical": false,
        "estimatedMinutes": 5,
        "recordingGuide": {
          "setup": "Prasad thali tayaar rakhein — kela, panchamrit, sheera",
          "doThis": "Prasad camera ko dikhayein aur vitaran karte hue mantra bolein",
          "sayThis": "ओम नमो भगवते वासुदेवाय। Prasad sabko diya ja raha hai।",
          "commonMistakes": null
        },
        "verification": {
          "requiredPhrases": ["प्रसाद", "पंचामृत"],
          "minimumDurationSeconds": 60
        }
      }
    ]
  },
  "Durga Puja": {
    category: "Festival",
    default_duration_min: 120,
    sections: [
      {
        id: "dhyana_avahana",
        name: "Dhyana and Avahana",
        description: "Meditation and invocation of Goddess Durga.",
        mantra: "Sarvamangala Mangalye Shive Sarvartha Sadhike",
        requiredPhrases: ["सर्वमंगल", "आवाहन", "दुर्गा", "देवी"],
        minimumDurationSeconds: 60,
        critical: true,
        order: 1
      },
      {
        id: "asana",
        name: "Asana and Padya",
        description: "Offering seat and water to wash the feet.",
        mantra: "Aneka Ratnasamyuktam Nanamanigananvitam",
        requiredPhrases: ["आसन", "पाद्य", "समर्पयामि"],
        minimumDurationSeconds: 30,
        critical: true,
        order: 2
      },
      {
        id: "snana",
        name: "Snana (Panchamrita Snana)",
        description: "Water offered for bath including Panchamrita.",
        mantra: "Payodadhi Ghritam Kshiram Sitaya Cha Samanvitam",
        requiredPhrases: ["स्नान", "पञ्चामृत", "समर्पयामि"],
        minimumDurationSeconds: 120,
        critical: true,
        order: 3
      },
      {
        id: "vastra_abhushana",
        name: "Vastra and Abhushana",
        description: "Offering new clothes and jewelry.",
        mantra: "Vastram Cha Soma Daivatyam Lajjayastu Nivaranam",
        requiredPhrases: ["वस्त्र", "आभूषण"],
        minimumDurationSeconds: 60,
        critical: false,
        order: 4
      },
      {
        id: "chandan_roli",
        name: "Chandan and Roli",
        description: "Offering Chandan and Roli (Kumkuma).",
        mantra: "Paramananda Saubhagyam Paripurnam Digantare",
        requiredPhrases: ["चन्दन", "कुंकुम", "रोली"],
        minimumDurationSeconds: 30,
        critical: false,
        order: 5
      },
      {
        id: "pushpanjali_bilvapatra",
        name: "Pushpanjali and Bilvapatra",
        description: "Offering flowers and Bael leaves.",
        mantra: "Mandara Parijatadi Patali Ketakani Cha",
        requiredPhrases: ["पुष्पाञ्जलि", "बिल्वपत्र", "पुष्प"],
        minimumDurationSeconds: 60,
        critical: true,
        order: 6
      },
      {
        id: "dhoop_deep",
        name: "Dhoop and Deep Samarpan",
        description: "Offering incense and lamp.",
        mantra: "Dashanga Guggula Dhupam Chandanagaru Samyutam",
        requiredPhrases: ["धूप", "दीप", "दर्शयामि"],
        minimumDurationSeconds: 60,
        critical: true,
        order: 7
      },
      {
        id: "naivedya",
        name: "Naivedya and Rituphala",
        description: "Offering food and seasonal fruits.",
        mantra: "Annam Chaturvidham Svadu Rasaih Shadbhih Samanvitam",
        requiredPhrases: ["नैवेद्य", "फल", "निवेदयामि"],
        minimumDurationSeconds: 120,
        critical: true,
        order: 8
      },
      {
        id: "nirajan",
        name: "Nirajan (Aarti)",
        description: "Aarti performed with camphor.",
        mantra: "Nirajanam Sumangalyam Karpurena Samanvitam",
        requiredPhrases: ["नीराजन", "आरती", "कर्पूर"],
        minimumDurationSeconds: 120,
        critical: true,
        order: 9
      }
    ]
  },
  "Ganesh Puja": {
    category: "General",
    default_duration_min: 90,
    sections: [
      {
        id: "avahana_pratishthapana",
        name: "Avahana and Pratishthapana",
        description: "Invocation and installation of Lord Ganesha.",
        mantra: "He Heramba Tvamehyehi Hyambikatryambakatmaja",
        requiredPhrases: ["आवाहन", "प्रतिष्ठापन", "हेरम्ब"],
        minimumDurationSeconds: 60,
        critical: true,
        order: 1
      },
      {
        id: "asana_padya_arghya",
        name: "Asana, Padya, Arghya",
        description: "Offering seat, water to wash feet, and scented water.",
        mantra: "Om Sarvatirthasamudbhutam Padyam Gandhadibhiryutam",
        requiredPhrases: ["आसन", "पाद्य", "अर्घ्य"],
        minimumDurationSeconds: 60,
        critical: true,
        order: 2
      },
      {
        id: "panchamrita_snana",
        name: "Panchamrita Snana",
        description: "Bath with a mixture of milk, curd, honey, Ghee, and sugar.",
        mantra: "Panchamritam Mayaanitam Payo Dadhi Ghritam Madhu",
        requiredPhrases: ["स्नान", "पञ्चामृत", "शुद्धोदक"],
        minimumDurationSeconds: 180,
        critical: true,
        order: 3
      },
      {
        id: "vastra_yajnopavita",
        name: "Vastra and Yajnopavita",
        description: "Offering new clothes and sacred thread.",
        mantra: "Shitavatoshnasantranam Lajjaya Rakshanam Param",
        requiredPhrases: ["वस्त्र", "यज्ञोपवीत"],
        minimumDurationSeconds: 60,
        critical: false,
        order: 4
      },
      {
        id: "pushpa_durva",
        name: "Pushpa and Durva",
        description: "Offering garland and Durva grass with leaflets.",
        mantra: "Durvankuran Suharitanamritan Mangalapradan",
        requiredPhrases: ["पुष्प", "दूर्वा", "समर्पयामि"],
        minimumDurationSeconds: 90,
        critical: true,
        order: 5
      },
      {
        id: "dhupa_dipa",
        name: "Dhupa and Dipa",
        description: "Offering Dhoop (incense) and deepa (lamp).",
        mantra: "Vanaspatirasodbhuto Gandhadhyo Gandha Uttamah",
        requiredPhrases: ["धूप", "दीप", "प्रकाश"],
        minimumDurationSeconds: 60,
        critical: true,
        order: 6
      },
      {
        id: "naivedya",
        name: "Naivedya (Modak)",
        description: "Offering food (Modaks, fruits, etc.).",
        mantra: "Naivedyam Grihyatam Deva Bhaktim Me Hyachalam Kuru",
        requiredPhrases: ["नैवेद्य", "मोदक", "समर्पयामि"],
        minimumDurationSeconds: 90,
        critical: true,
        order: 7
      },
      {
        id: "nirajan_visarjan",
        name: "Aarti and Visarjan",
        description: "Consecration with Aarti and conclusion.",
        mantra: "Kadaligarbhasambhutam Karpuram Tu Pradipitam",
        requiredPhrases: ["आरती", "नीराजन", "विसर्जन"],
        minimumDurationSeconds: 120,
        critical: true,
        order: 8
      }
    ]
  },
  "Navratri Puja": {
    category: "Festival",
    default_duration_min: 180,
    sections: [
      {
        id: "ghatasthapana",
        name: "Ghatasthapana",
        description: "Installation of the Kalash, invoking Goddess Durga.",
        mantra: "Gange cha Yamune chaiva Godavari Saraswati",
        requiredPhrases: ["घटस्थापना", "कलश", "वरुण"],
        minimumDurationSeconds: 180,
        critical: true,
        order: 1
      },
      {
        id: "shodashopachara_puja",
        name: "Shodashopachara Puja",
        description: "16-step worship of Goddess Durga.",
        mantra: "Sarvamangala Mangalye Shive Sarvartha Sadhike",
        requiredPhrases: ["आवाहन", "स्नान", "वस्त्र", "नैवेद्य"],
        minimumDurationSeconds: 600,
        critical: true,
        order: 2
      },
      {
        id: "durga_saptashati_path",
        name: "Durga Saptashati Path",
        description: "Recitation of the Devi Mahatmya.",
        mantra: "Om Asya Shri Chandi Kavachasya Brahma Hrishi...",
        requiredPhrases: ["सप्तशती", "पाठ", "अध्याय", "कवच"],
        minimumDurationSeconds: 1800,
        critical: true,
        order: 3
      },
      {
        id: "kanya_pujan",
        name: "Kanya Pujan",
        description: "Inviting girls for meal and offering gifts.",
        mantra: "Sarvasvarupe! Sarveshe Sarvashakti Svarupini",
        requiredPhrases: ["कन्या", "पूजन", "कुमारि"],
        minimumDurationSeconds: 300,
        critical: false,
        order: 4
      },
      {
        id: "aarti_pushpanjali",
        name: "Aarti and Pushpanjali",
        description: "Offering flowers and waving lamps.",
        mantra: "Om Jai Ambe Gauri",
        requiredPhrases: ["आरती", "अम्बे", "गौरी", "पुष्पाञ्जलि"],
        minimumDurationSeconds: 120,
        critical: true,
        order: 5
      }
    ]
  }
};

async function seed() {
  console.log('Seeding puja templates into puja_registry table...');
  try {
    for (const [name, data] of Object.entries(pujaScripts)) {
      await pool.query(
        `INSERT INTO puja_registry (name, category, default_duration_min, default_checklist, is_active)
         VALUES ($1, $2, $3, $4, true)
         ON CONFLICT (name) DO UPDATE SET 
           default_checklist = EXCLUDED.default_checklist,
           is_active = true`,
        [name, data.category, data.default_duration_min, JSON.stringify(data.sections)]
      );
      console.log(`- Upserted: ${name}`);
    }
    console.log('Success!');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding puja templates:', err);
    process.exit(1);
  }
}

seed();
