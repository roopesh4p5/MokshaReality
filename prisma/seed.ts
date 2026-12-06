import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Bengaluru-focused Moksha Realty database...");

  // 1. Users
  const adminPasswordHash = await bcrypt.hash(
    process.env.ADMIN_INITIAL_PASSWORD || "Moksha@2026",
    10
  );
  const teamPasswordHash = await bcrypt.hash(
    process.env.TEAM_INITIAL_PASSWORD || "Team@2026",
    10
  );

  const neelima = await prisma.user.upsert({
    where: { email: "neelimagupta.realtor@gmail.com" },
    update: {},
    create: {
      name: "Neelima Gupta",
      email: "neelimagupta.realtor@gmail.com",
      phone: "+91 80735 57133",
      passwordHash: adminPasswordHash,
      role: "SUPER_ADMIN",
      active: true,
    },
  });

  const salesManager = await prisma.user.upsert({
    where: { email: "arjun.mehta@moksharealty.com" },
    update: {},
    create: {
      name: "Arjun Mehta",
      email: "arjun.mehta@moksharealty.com",
      phone: "+91 98450 11223",
      passwordHash: teamPasswordHash,
      role: "SALES_MANAGER",
      active: true,
    },
  });

  const salesExec = await prisma.user.upsert({
    where: { email: "priya.nair@moksharealty.com" },
    update: {},
    create: {
      name: "Priya Nair",
      email: "priya.nair@moksharealty.com",
      phone: "+91 98450 44556",
      passwordHash: teamPasswordHash,
      role: "SALES_EXECUTIVE",
      active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "content@moksharealty.com" },
    update: {},
    create: {
      name: "Rohan Kulkarni",
      email: "content@moksharealty.com",
      phone: "+91 98860 77889",
      passwordHash: teamPasswordHash,
      role: "CONTENT_MANAGER",
      active: true,
    },
  });

  const roopeshPasswordHash = await bcrypt.hash("Test@123", 10);
  await prisma.user.upsert({
    where: { email: "roopesh4p5@gmail.com" },
    update: {
      passwordHash: roopeshPasswordHash,
      role: "ADMIN",
      active: true,
    },
    create: {
      name: "Roopesh",
      email: "roopesh4p5@gmail.com",
      phone: null,
      passwordHash: roopeshPasswordHash,
      role: "ADMIN",
      active: true,
    },
  });

  // 2. City: Bengaluru
  const bangalore = await prisma.city.upsert({
    where: { slug: "bangalore" },
    update: {
      overview:
        "India's technology and global capability center hub, offering resilient end-user demand, expanding Namma Metro corridors, and marquee residential communities across Whitefield, Sarjapur Road, Hebbal, Devanahalli, and Kanakapura Road.",
      seoTitle: "Luxury Flats, Villas & Upcoming Projects in Bengaluru (Bangalore) | Moksha Realty",
      seoDescription:
        "Explore Karnataka RERA-verified apartments, pre-launch projects, gated villas, and residential plots in Whitefield, Sarjapur Road, Hebbal, and Devanahalli with Neelima Gupta.",
    },
    create: {
      name: "Bengaluru",
      slug: "bangalore",
      state: "Karnataka",
      overview:
        "India's technology and global capability center hub, offering resilient end-user demand, expanding Namma Metro corridors, and marquee residential communities across Whitefield, Sarjapur Road, Hebbal, Devanahalli, and Kanakapura Road.",
      heroImage: "/images/hero-luxury-residence.jpg",
      seoTitle: "Luxury Flats, Villas & Upcoming Projects in Bengaluru (Bangalore) | Moksha Realty",
      seoDescription:
        "Explore Karnataka RERA-verified apartments, pre-launch projects, gated villas, and residential plots in Whitefield, Sarjapur Road, Hebbal, and Devanahalli with Neelima Gupta.",
      displayOrder: 1,
      isActive: true,
    },
  });

  // 3. Bengaluru Localities (all 11 PRD micro-markets)
  const bangaloreLocalities = [
    {
      name: "Whitefield",
      slug: "whitefield",
      avgPricePerSqft: "₹11,200 – ₹15,800 / sq.ft",
      appreciationNote: "Purple Line Metro operational; strong ITPL & EPIP enterprise tenant pool.",
      metroConnectivity: "Kadugodi, Hopefarm & Pattandur Agrahara Metro Stations (Purple Line)",
      itParksNearby: "ITPL, Prestige Shantiniketan Tech Park, Bagmane Solarium City",
      schoolsNearby: "Deens Academy, Chrysalis High, Gopalan International School",
      hospitalsNearby: "Manipal Hospital Whitefield, Vydehi Institute, Aster Whitefield",
      image: "/images/project-whitefield-towers.jpg",
      overview:
        "Bengaluru's flagship East IT corridor combining mature retail malls, international schools, and operational Purple Line Metro connectivity.",
      seoTitle: "Flats & Upcoming Projects in Whitefield, Bengaluru | Moksha Realty",
      seoDescription:
        "Discover RERA-verified 2, 3 & 4 BHK apartments and new launches in Whitefield near Hope Farm Metro & ITPL.",
      isFeatured: true,
      displayOrder: 1,
    },
    {
      name: "Sarjapur Road",
      slug: "sarjapur-road",
      avgPricePerSqft: "₹10,500 – ₹14,500 / sq.ft",
      appreciationNote: "High family end-user velocity backed by Outer Ring Road tech belt & upcoming Metro Phase 3A.",
      metroConnectivity: "Upcoming Sarjapur–Hebbal Red Line & Bellandur ORR Junction",
      itParksNearby: "RGA Tech Park, Wipro SEZ, Ecospace & Ecoworld (ORR)",
      schoolsNearby: "Oakridge International, Greenwood High, TISB, Inventure Academy",
      hospitalsNearby: "Motherhood Hospital, Cloudnine, Manipal Hospital Sarjapur",
      image: "/images/project-sarjapur-enclave.jpg",
      overview:
        "One of Bengaluru's most sought-after residential belts known for expansive integrated townships, international schools, and ORR tech access.",
      seoTitle: "Apartments & Pre-Launch Projects on Sarjapur Road, Bangalore | Moksha Realty",
      seoDescription:
        "Explore luxury apartments, townships, and pre-launch projects on Sarjapur Road near Wipro SEZ and Greenwood High.",
      isFeatured: true,
      displayOrder: 2,
    },
    {
      name: "Hebbal",
      slug: "hebbal",
      avgPricePerSqft: "₹13,500 – ₹18,500 / sq.ft",
      appreciationNote: "Prime North Bengaluru luxury gateway connecting CBD to Kempegowda International Airport.",
      metroConnectivity: "Upcoming Airport Blue Line (Hebbal Multimodal Hub)",
      itParksNearby: "Manyata Tech Park, Kirloskar Business Park, L&T Tech Park",
      schoolsNearby: "Trio World Academy, Canadian International, Vidyashilp Academy",
      hospitalsNearby: "Aster CMI Hospital, Manipal Hospital Hebbal, Baptist Hospital",
      image: "/images/project-hebbal-penthouse.jpg",
      overview:
        "Anchored by Hebbal Lake and Manyata Tech Park, Hebbal commands premium luxury appreciation with rapid airport and CBD access.",
      seoTitle: "Luxury Flats & Lakefront Apartments in Hebbal, Bengaluru | Moksha Realty",
      seoDescription:
        "Browse ready-to-move and upcoming 3 & 4 BHK luxury homes in Hebbal near Manyata Tech Park and Hebbal Lake.",
      isFeatured: true,
      displayOrder: 3,
    },
    {
      name: "Devanahalli",
      slug: "devanahalli",
      avgPricePerSqft: "₹7,800 – ₹11,800 / sq.ft",
      appreciationNote: "Aerospace SEZ, Foxconn campus & Airport Metro fueling long-term villa & plotted growth.",
      metroConnectivity: "Upcoming KIA Airport Express Blue Line & Satellite Town Ring Road",
      itParksNearby: "KIADB Aerospace Park, Devanahalli Business Park, Prestige Tech Cloud",
      schoolsNearby: "Stonehill International, Akash International, Delhi Public School North",
      hospitalsNearby: "Akash Super Speciality Hospital, Ramaiah Leena Hospital",
      image: "/images/project-devanahalli-villas.jpg",
      overview:
        "North Bengaluru's premier destination for low-density gated villa estates, plotted developments, and future-ready airport corridor investments.",
      seoTitle: "Luxury Villas & Plots in Devanahalli, North Bengaluru | Moksha Realty",
      seoDescription:
        "Discover RERA-verified gated villa communities and residential plots near Bengaluru International Airport in Devanahalli.",
      isFeatured: true,
      displayOrder: 4,
    },
    {
      name: "Kanakapura Road",
      slug: "kanakapura-road",
      avgPricePerSqft: "₹9,200 – ₹13,200 / sq.ft",
      appreciationNote: "Operational Green Line Metro and lush green belts driving high residential livability.",
      metroConnectivity: "Silk Institute, Thalaghattapura & Vajarahalli Metro (Green Line)",
      itParksNearby: "Global Village Tech Park, Brigade Software Park, Electronic City via NICE Road",
      schoolsNearby: "Delhi Public School South, Kumarans, Valley School",
      hospitalsNearby: "Sagar Hospitals, Apollo Speciality, Cura Hospital",
      image: "/images/project-kanakapura-plots.jpg",
      overview:
        "A serene South Bengaluru residential corridor prized for operational metro access, Art of Living proximity, and spacious plotted and apartment communities.",
      seoTitle: "Plots & Apartments on Kanakapura Road, South Bengaluru | Moksha Realty",
      seoDescription:
        "Explore RERA-approved villa plots and apartments near Silk Institute Metro on Kanakapura Road, Bangalore.",
      isFeatured: true,
      displayOrder: 5,
    },
    {
      name: "Electronic City",
      slug: "electronic-city",
      avgPricePerSqft: "₹7,500 – ₹10,600 / sq.ft",
      appreciationNote: "Elevated expressway & Yellow Line Metro unlocking strong rental yields.",
      metroConnectivity: "Electronic City & Bommasandra Stations (Yellow Line)",
      itParksNearby: "Infosys Campus, Wipro, Tech Mahindra, Biocon",
      schoolsNearby: "Treamis World School, Ebenezer International, DPS Electronic City",
      hospitalsNearby: "Narayana Health City, Kauvery Hospital, Springleaf",
      image: "/images/project-sarjapur-enclave.jpg",
      overview:
        "Established South-East IT powerhouse offering high-value gated apartments and reliable corporate rental demand.",
      isFeatured: true,
      displayOrder: 6,
    },
    {
      name: "Yelahanka",
      slug: "yelahanka",
      avgPricePerSqft: "₹9,000 – ₹12,800 / sq.ft",
      appreciationNote: "Wide tree-lined avenues, lake ecosystems, and airport highway connectivity.",
      metroConnectivity: "Upcoming Blue Line Yelahanka Cross",
      itParksNearby: "Manyata Tech Park, Embassy Kirloskar, North Gate",
      schoolsNearby: "Canadian International, Ryan International, Vidyashilp",
      hospitalsNearby: "Aster CMI, Navachethana, Cytecare Cancer Hospital",
      image: "/images/project-hebbal-penthouse.jpg",
      overview:
        "Green, well-planned North Bengaluru residential hub favored by aviation executives, senior professionals, and end-user families.",
      isFeatured: true,
      displayOrder: 7,
    },
    {
      name: "Thanisandra",
      slug: "thanisandra",
      avgPricePerSqft: "₹9,800 – ₹13,400 / sq.ft",
      appreciationNote: "Direct Manyata Tech Park proximity and Bhartiya City mixed-use ecosystem.",
      metroConnectivity: "Nagawara Metro Interchange (10 mins)",
      itParksNearby: "Manyata Tech Park, Bhartiya City BCIT",
      schoolsNearby: "Chaman Bhartiya School, Kensri School, Delhi Public School",
      hospitalsNearby: "Aster CMI, Cloudnine HRBR, Baptist Hospital",
      image: "/images/hero-luxury-residence.jpg",
      overview:
        "High-growth North Bengaluru residential corridor favored by Manyata professionals and NRI investors.",
      isFeatured: true,
      displayOrder: 8,
    },
    {
      name: "Hennur",
      slug: "hennur",
      avgPricePerSqft: "₹9,500 – ₹13,000 / sq.ft",
      appreciationNote: "Alternative airport corridor minutes from Manyata Tech Park.",
      metroConnectivity: "Nagawara Interchange (Blue & Pink Lines)",
      itParksNearby: "Manyata Tech Park, Bhartiya City IT Park, Karle Town Centre",
      schoolsNearby: "Legacy School, Bangalore International School, Kristu Jayanti",
      hospitalsNearby: "Cratis Hospital, Regal Hospital, Aster CMI",
      image: "/images/project-whitefield-towers.jpg",
      overview:
        "Rapidly maturing North-East residential micro-market popular for modern lifestyle apartments and boutique villa rows.",
      isFeatured: false,
      displayOrder: 9,
    },
    {
      name: "Bannerghatta Road",
      slug: "bannerghatta-road",
      avgPricePerSqft: "₹9,800 – ₹13,800 / sq.ft",
      appreciationNote: "Pink Line Metro expansion boosting South Bengaluru core connectivity.",
      metroConnectivity: "Upcoming Kalena Agrahara – Nagawara Pink Line",
      itParksNearby: "Kalyani Magnum, Oracle Campus, HSBC & Accenture Hub",
      schoolsNearby: "BGS National Public School, Ryan International, IIM Bangalore",
      hospitalsNearby: "Apollo Hospitals Bannerghatta, Fortis Hospital",
      image: "/images/project-sarjapur-enclave.jpg",
      overview:
        "Established South Bengaluru artery blending premier healthcare, IIM-B neighborhood prestige, and upscale gated residences.",
      isFeatured: false,
      displayOrder: 10,
    },
    {
      name: "Varthur",
      slug: "varthur",
      avgPricePerSqft: "₹9,600 – ₹13,200 / sq.ft",
      appreciationNote: "Strategic bridge linking Whitefield ITPL with Sarjapur Road ORR.",
      metroConnectivity: "Whitefield Kadugodi & Hope Farm Metro (15 mins)",
      itParksNearby: "ITPL, Prestige Technostar, Cessna Business Park",
      schoolsNearby: "Chrysalis High Varthur, Greenwood High, TISB",
      hospitalsNearby: "Manipal Hospital Varthur Road, Sakra World Hospital",
      image: "/images/project-whitefield-towers.jpg",
      overview:
        "Fast-evolving East Bengaluru micro-market ideal for spacious lakeside apartments and family townships.",
      isFeatured: false,
      displayOrder: 11,
    },
  ];

  const localityMap: Record<string, string> = {};
  for (const loc of bangaloreLocalities) {
    const rec = await prisma.locality.upsert({
      where: { slug: loc.slug },
      update: { ...loc, cityId: bangalore.id },
      create: { ...loc, cityId: bangalore.id },
    });
    localityMap[loc.slug] = rec.id;
  }

  // 4. Builders (Bengaluru Tier-1 Developers)
  const buildersData = [
    {
      name: "Prestige Group",
      slug: "prestige-group",
      tagline: "Add Prestige to Your Life",
      description:
        "Bengaluru's iconic CRISIL DA1+ rated developer with landmark residential townships, luxury high-rises, and commercial hubs across Whitefield, Hebbal, and Sarjapur.",
      establishedYear: 1986,
      completedProjectsCount: 300,
      headquarters: "Bengaluru",
    },
    {
      name: "Sobha Limited",
      slug: "sobha-limited",
      tagline: "Passion at Work",
      description:
        "Headquartered in Bengaluru, renowned for backward-integrated German engineering precision, architectural detailing, and timeless luxury apartments and villa estates.",
      establishedYear: 1995,
      completedProjectsCount: 140,
      headquarters: "Bengaluru",
    },
    {
      name: "Brigade Group",
      slug: "brigade-group",
      tagline: "Building Positive Experiences",
      description:
        "Pioneering mixed-use enclaves, World Trade Center Bengaluru, and sustainable residential communities across North, East, and South Bangalore.",
      establishedYear: 1986,
      completedProjectsCount: 275,
      headquarters: "Bengaluru",
    },
    {
      name: "Godrej Properties",
      slug: "godrej-properties",
      tagline: "Brighter Living",
      description:
        "Combines 125+ years of Godrej trust with IGBC platinum-certified biophilic architecture across Thanisandra, Kanakapura Road, and Whitefield.",
      establishedYear: 1990,
      completedProjectsCount: 110,
      headquarters: "Mumbai / Bengaluru",
    },
    {
      name: "Assetz Property Group",
      slug: "assetz-property-group",
      tagline: "Better Design. Better Living.",
      description:
        "Bengaluru-focused developer celebrated for high carpet-area efficiency, sustainable urban design, and serene low-density layouts on Sarjapur Road and Hennur.",
      establishedYear: 2006,
      completedProjectsCount: 35,
      headquarters: "Bengaluru",
    },
    {
      name: "Sattva Group",
      slug: "sattva-group",
      tagline: "Trust Built Over Decades",
      description:
        "Diversified Bengaluru real estate leader crafting luxury homes and Grade-A IT parks across ORR, Whitefield, and North Bengaluru.",
      establishedYear: 1993,
      completedProjectsCount: 145,
      headquarters: "Bengaluru",
    },
  ];

  const builderMap: Record<string, string> = {};
  for (const b of buildersData) {
    const rec = await prisma.builder.upsert({
      where: { slug: b.slug },
      update: {
        ...b,
        seoTitle: `${b.name} Projects in Bengaluru (Bangalore) | Moksha Realty`,
        seoDescription: `Explore upcoming, pre-launch, and ready residences in Bengaluru by ${b.name} with verified Karnataka RERA guidance from Moksha Realty.`,
      },
      create: {
        ...b,
        seoTitle: `${b.name} Projects in Bengaluru (Bangalore) | Moksha Realty`,
        seoDescription: `Explore upcoming, pre-launch, and ready residences in Bengaluru by ${b.name} with verified Karnataka RERA guidance from Moksha Realty.`,
        isFeatured: true,
      },
    });
    builderMap[b.slug] = rec.id;
  }

  // 5. Projects (8 Rich Curated Bengaluru Projects)
  const projectsData = [
    {
      title: "Prestige Pinewood Crest",
      slug: "prestige-pinewood-crest-whitefield",
      builderId: builderMap["prestige-group"],
      cityId: bangalore.id,
      localityId: localityMap["whitefield"],
      address: "EPIP Zone Road, Off Hope Farm Junction, Whitefield, Bengaluru 560066",
      latitude: 12.9784,
      longitude: 77.7498,
      description:
        "An iconic twin-tower biophilic sanctuary in the heart of Whitefield featuring cantilevered sky decks, 80% open landscaped greens, and direct walkability to Kadugodi Metro and ITPL tech parks.",
      highlights: JSON.stringify([
        "80% open landscaped podium with reflexology gardens",
        "45,000 sq.ft signature clubhouse with heated infinity pool",
        "Zero vehicular movement on the podium level",
        "6 minutes from Hope Farm & Kadugodi Purple Line Metro",
      ]),
      category: "APARTMENT",
      transactionType: "BUY",
      status: "NEW_LAUNCH",
      priceMinLakhs: 165,
      priceMaxLakhs: 295,
      priceDisplay: "₹1.65 Cr – ₹2.95 Cr",
      priceQualifier: "CONFIRMED",
      configurations: "3, 3.5 & 4 BHK",
      bhkTags: "3,3.5,4",
      areaMinSqft: 1780,
      areaMaxSqft: 2890,
      totalLandArea: "9.4 Acres",
      towersCount: 4,
      unitsCount: 520,
      furnishing: "UNFURNISHED",
      possessionDate: "Dec 2029",
      reraNumber: "PRM/KA/RERA/1251/446/PR/260412/007812",
      reraStatus: "VERIFIED",
      reraSource: "Karnataka RERA Official Portal",
      reraLastChecked: new Date("2026-11-20"),
      amenities: JSON.stringify([
        "Infinity Edge Pool",
        "45,000 sq.ft Clubhouse",
        "Co-Working Lounge",
        "Indoor Squash & Badminton",
        "EV Fast-Charging Bays",
        "Sky Yoga Pavilion",
        "24/7 Biometric Security",
        "Pet Park",
      ]),
      images: JSON.stringify([
        "/images/project-whitefield-towers.jpg",
        "/images/interior-luxury-living.jpg",
        "/images/hero-luxury-residence.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "3 BHK Luxe Corner",
          config: "3 BHK",
          areaSqft: "1,780 sq.ft SBA",
          priceNote: "Confirmed ₹1.65 Cr*",
          image: "/images/interior-luxury-living.jpg",
        },
        {
          title: "3.5 BHK + Maid's Suite",
          config: "3.5 BHK",
          areaSqft: "2,240 sq.ft SBA",
          priceNote: "Confirmed ₹2.15 Cr*",
          image: "/images/project-whitefield-towers.jpg",
        },
        {
          title: "4 BHK Sky Residence",
          config: "4 BHK",
          areaSqft: "2,890 sq.ft SBA",
          priceNote: "Confirmed ₹2.95 Cr*",
          image: "/images/hero-luxury-residence.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/prestige-pinewood-crest-whitefield",
      nearbyLandmarks: JSON.stringify([
        { name: "Hope Farm Metro Station", category: "Metro", distance: "1.4 km" },
        { name: "ITPL Tech Park", category: "IT Park", distance: "2.1 km" },
        { name: "Manipal Hospital Whitefield", category: "Hospital", distance: "2.8 km" },
        { name: "Deens Academy", category: "School", distance: "3.2 km" },
      ]),
      isFeatured: true,
      isLuxury: true,
      isInvestmentPick: true,
      homepageOrder: 1,
      publishStatus: "PUBLISHED",
      seoTitle: "Prestige Pinewood Crest Whitefield | 3 & 4 BHK Luxury Flats Bengaluru",
      seoDescription:
        "Discover Prestige Pinewood Crest in Whitefield, Bengaluru. Karnataka RERA verified 3 & 4 BHK sky-deck apartments near Hope Farm Metro.",
    },
    {
      title: "Sobha Sanctuary Devanahalli",
      slug: "sobha-sanctuary-devanahalli",
      builderId: builderMap["sobha-limited"],
      cityId: bangalore.id,
      localityId: localityMap["devanahalli"],
      address: "IVC Road, Near Aerospace Park, Devanahalli, Bengaluru 562110",
      latitude: 13.2145,
      longitude: 77.6743,
      description:
        "Low-density luxury courtyard villas crafted with limestone facades, teakwood louvers, and private plunge pools—just 15 minutes from Kempegowda International Airport.",
      highlights: JSON.stringify([
        "Only 8 villas per acre with private landscaped gardens",
        "Sobha German-engineered precast & artisan finishes",
        "Equestrian promenade & 35,000 sq.ft Mediterranean clubhouse",
        "15 mins to Kempegowda International Airport Terminal 2",
      ]),
      category: "VILLA",
      transactionType: "BUY",
      status: "UNDER_CONSTRUCTION",
      priceMinLakhs: 340,
      priceMaxLakhs: 495,
      priceDisplay: "₹3.40 Cr – ₹4.95 Cr",
      priceQualifier: "CONFIRMED",
      configurations: "4 BHK Signature Villas",
      bhkTags: "4,4+",
      areaMinSqft: 3200,
      areaMaxSqft: 4450,
      totalLandArea: "22 Acres",
      towersCount: null,
      unitsCount: 176,
      furnishing: "UNFURNISHED",
      possessionDate: "Jun 2028",
      reraNumber: "PRM/KA/RERA/1250/303/PR/251109/006941",
      reraStatus: "VERIFIED",
      reraSource: "Karnataka RERA Official Portal",
      reraLastChecked: new Date("2026-11-18"),
      amenities: JSON.stringify([
        "Private Plunge Pool Option",
        "35,000 sq.ft Clubhouse",
        "Tennis Courts",
        "Tree-Lined Cycling Boulevard",
        "Organic Orchard",
        "Amphitheatre",
        "Solar Street Lighting",
        "24/7 Perimeter Security",
      ]),
      images: JSON.stringify([
        "/images/project-devanahalli-villas.jpg",
        "/images/interior-luxury-living.jpg",
        "/images/project-kanakapura-plots.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "4 BHK Courtyard Villa (Type A)",
          config: "4 BHK",
          areaSqft: "3,200 sq.ft Built-Up / 2,400 Plot",
          priceNote: "₹3.40 Cr Onwards",
          image: "/images/project-devanahalli-villas.jpg",
        },
        {
          title: "4+ BHK Presidential Corner Villa",
          config: "4+ BHK",
          areaSqft: "4,450 sq.ft Built-Up / 3,600 Plot",
          priceNote: "₹4.95 Cr Onwards",
          image: "/images/interior-luxury-living.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/sobha-sanctuary-devanahalli",
      nearbyLandmarks: JSON.stringify([
        { name: "Kempegowda Int'l Airport", category: "Airport", distance: "12.5 km" },
        { name: "KIADB Aerospace Park", category: "IT Park", distance: "7.8 km" },
        { name: "Stonehill International School", category: "School", distance: "8.4 km" },
        { name: "Akash Super Speciality Hospital", category: "Hospital", distance: "6.5 km" },
      ]),
      isFeatured: true,
      isLuxury: true,
      isInvestmentPick: true,
      homepageOrder: 2,
      publishStatus: "PUBLISHED",
      seoTitle: "Sobha Sanctuary Villas Devanahalli | 4 BHK Luxury Villas North Bengaluru",
      seoDescription:
        "Explore Karnataka RERA-verified 4 BHK courtyard villas at Sobha Sanctuary, IVC Road, Devanahalli near Bengaluru Airport.",
    },
    {
      title: "Assetz Aurelia Sarjapur",
      slug: "assetz-aurelia-sarjapur-road",
      builderId: builderMap["assetz-property-group"],
      cityId: bangalore.id,
      localityId: localityMap["sarjapur-road"],
      address: "Off Sarjapur–Marathahalli Road, Near Wipro SEZ, Bengaluru 560035",
      latitude: 12.9094,
      longitude: 77.6975,
      description:
        "Thoughtfully crafted 2.5, 3 & 3.5 BHK residences boasting 73% carpet-area efficiency, expansive sit-out balconies, and a boutique glass clubhouse along Sarjapur's thriving school & tech belt.",
      highlights: JSON.stringify([
        "73% best-in-class carpet-area efficiency",
        "IGBC Gold certified sustainable design with rainwater harvesting",
        "10 mins to Wipro SEZ & Greenwood High International",
        "Vastu-compliant East & North entry residences",
      ]),
      category: "APARTMENT",
      transactionType: "BUY",
      status: "PRE_LAUNCH",
      priceMinLakhs: 128,
      priceMaxLakhs: 210,
      priceDisplay: "₹1.28 Cr* – ₹2.10 Cr* (Indicative)",
      priceQualifier: "INDICATIVE",
      configurations: "2.5, 3 & 3.5 BHK",
      bhkTags: "2.5,3,3.5",
      areaMinSqft: 1490,
      areaMaxSqft: 2280,
      totalLandArea: "7.8 Acres",
      towersCount: 3,
      unitsCount: 410,
      furnishing: "UNFURNISHED",
      possessionDate: "Expected Q4 2029 (Indicative)",
      reraNumber: null,
      reraStatus: "PENDING_VERIFICATION",
      reraSource: "Pre-Launch Expression of Interest Dossier",
      reraLastChecked: new Date("2026-11-22"),
      amenities: JSON.stringify([
        "Glass Clubhouse Pavilion",
        "Semi-Olympic Pool",
        "Outdoor Cinema Lawn",
        "Co-Working Pods",
        "Kids' Discovery Zone",
        "Multi-Sport Court",
        "Jogging Trail",
      ]),
      images: JSON.stringify([
        "/images/project-sarjapur-enclave.jpg",
        "/images/interior-luxury-living.jpg",
        "/images/project-whitefield-towers.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "2.5 BHK Smart Study",
          config: "2.5 BHK",
          areaSqft: "1,490 sq.ft (Indicative)",
          priceNote: "Indicative ₹1.28 Cr*",
          image: "/images/project-sarjapur-enclave.jpg",
        },
        {
          title: "3 BHK Luxe Balcony",
          config: "3 BHK",
          areaSqft: "1,850 sq.ft (Indicative)",
          priceNote: "Indicative ₹1.62 Cr*",
          image: "/images/interior-luxury-living.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/assetz-aurelia-sarjapur-road",
      nearbyLandmarks: JSON.stringify([
        { name: "Wipro SEZ Sarjapur", category: "IT Park", distance: "3.1 km" },
        { name: "Greenwood High School", category: "School", distance: "2.6 km" },
        { name: "Manipal Hospital Sarjapur", category: "Hospital", distance: "4.0 km" },
        { name: "Bellandur ORR Junction", category: "Transit", distance: "5.2 km" },
      ]),
      isFeatured: true,
      isLuxury: false,
      isInvestmentPick: true,
      homepageOrder: 3,
      publishStatus: "PUBLISHED",
      seoTitle: "Assetz Aurelia Sarjapur Road | Pre-Launch 2.5 & 3 BHK Flats Bengaluru",
      seoDescription:
        "Early EOI access to Assetz Aurelia on Sarjapur Road, Bengaluru. High carpet efficiency 2.5, 3 & 3.5 BHK apartments near Wipro SEZ.",
    },
    {
      title: "Brigade Horizon Hebbal",
      slug: "brigade-horizon-hebbal",
      builderId: builderMap["brigade-group"],
      cityId: bangalore.id,
      localityId: localityMap["hebbal"],
      address: "Bellary Road, Opposite Hebbal Lake Promenade, Bengaluru 560024",
      latitude: 13.0452,
      longitude: 77.5892,
      description:
        "Ready-to-move lakefront luxury residences featuring rooftop infinity decks, floor-to-ceiling double-glazed windows, and immediate occupancy overlooking serene Hebbal Lake.",
      highlights: JSON.stringify([
        "Occupancy Certificate (OC) received — Ready to Move In",
        "Rooftop infinity pool & sky lounge overlooking Hebbal Lake",
        "5 minutes to Manyata Tech Park & Aster CMI Hospital",
        "Double-glazed acoustic windows & VRV air conditioning",
      ]),
      category: "APARTMENT",
      transactionType: "BUY",
      status: "READY_TO_MOVE",
      priceMinLakhs: 245,
      priceMaxLakhs: 410,
      priceDisplay: "₹2.45 Cr – ₹4.10 Cr",
      priceQualifier: "CONFIRMED",
      configurations: "3 & 4 BHK",
      bhkTags: "3,4",
      areaMinSqft: 2150,
      areaMaxSqft: 3420,
      totalLandArea: "5.2 Acres",
      towersCount: 2,
      unitsCount: 218,
      furnishing: "SEMI_FURNISHED",
      possessionDate: "Ready to Move (OC Received)",
      reraNumber: "PRM/KA/RERA/1251/309/PR/210315/004012",
      reraStatus: "VERIFIED",
      reraSource: "Karnataka RERA & BBMP OC Record",
      reraLastChecked: new Date("2026-11-15"),
      amenities: JSON.stringify([
        "Rooftop Infinity Pool",
        "Lake-View Sky Deck",
        "Concierge & Valet",
        "VRV Air Conditioning",
        "Private Screening Room",
        "Gymnasium & Pilates Studio",
      ]),
      images: JSON.stringify([
        "/images/project-hebbal-penthouse.jpg",
        "/images/interior-luxury-living.jpg",
        "/images/hero-luxury-residence.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "3 BHK Lakeview Suite",
          config: "3 BHK",
          areaSqft: "2,150 sq.ft SBA",
          priceNote: "₹2.45 Cr Confirmed",
          image: "/images/project-hebbal-penthouse.jpg",
        },
        {
          title: "4 BHK Panoramic Penthouse",
          config: "4 BHK",
          areaSqft: "3,420 sq.ft SBA",
          priceNote: "₹4.10 Cr Confirmed",
          image: "/images/interior-luxury-living.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/brigade-horizon-hebbal",
      nearbyLandmarks: JSON.stringify([
        { name: "Aster CMI Hospital", category: "Hospital", distance: "1.1 km" },
        { name: "Manyata Tech Park", category: "IT Park", distance: "4.2 km" },
        { name: "Trio World Academy", category: "School", distance: "3.5 km" },
        { name: "Hebbal Flyover / Airport Road", category: "Transit", distance: "0.9 km" },
      ]),
      isFeatured: true,
      isLuxury: true,
      isInvestmentPick: false,
      homepageOrder: 4,
      publishStatus: "PUBLISHED",
      seoTitle: "Brigade Horizon Hebbal | Ready to Move Lakefront Apartments Bengaluru",
      seoDescription:
        "Ready-to-move 3 & 4 BHK lakefront residences at Brigade Horizon, Hebbal, Bengaluru. OC received, Karnataka RERA verified.",
    },
    {
      title: "Godrej Aranya Plots Kanakapura",
      slug: "godrej-aranya-plots-kanakapura",
      builderId: builderMap["godrej-properties"],
      cityId: bangalore.id,
      localityId: localityMap["kanakapura-road"],
      address: "Off Kanakapura Main Road, Near Silk Institute Metro, Bengaluru 560062",
      latitude: 12.8632,
      longitude: 77.5295,
      description:
        "A serene 28-acre gated residential plotted development featuring cobblestone avenues, underground utilities, zen botanical gardens, and a 22,000 sq.ft heritage clubhouse.",
      highlights: JSON.stringify([
        "BMRDA / RERA approved gated plotted estate with clear A-Khata",
        "100% underground cabling, fiber optics & STP network",
        "7 mins from Silk Institute Green Line Metro Station",
        "Ready-for-registration villa plots from 1,200 to 2,400 sq.ft",
      ]),
      category: "PLOT",
      transactionType: "BUY",
      status: "NEW_LAUNCH",
      priceMinLakhs: 92,
      priceMaxLakhs: 185,
      priceDisplay: "₹92 Lakhs – ₹1.85 Cr",
      priceQualifier: "CONFIRMED",
      configurations: "1200, 1500 & 2400 sq.ft Plots",
      bhkTags: "PLOT",
      areaMinSqft: 1200,
      areaMaxSqft: 2400,
      totalLandArea: "28 Acres",
      towersCount: null,
      unitsCount: 310,
      furnishing: "NA",
      possessionDate: "Dec 2027",
      reraNumber: "PRM/KA/RERA/1251/310/PR/260120/007120",
      reraStatus: "VERIFIED",
      reraSource: "Karnataka RERA Official Portal",
      reraLastChecked: new Date("2026-11-19"),
      amenities: JSON.stringify([
        "22,000 sq.ft Stone Clubhouse",
        "Zen Botanical Park",
        "Underground Utilities",
        "Padel & Tennis Courts",
        "Outdoor Yoga Deck",
        "24/7 Gated Security",
      ]),
      images: JSON.stringify([
        "/images/project-kanakapura-plots.jpg",
        "/images/project-devanahalli-villas.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "30x40 Standard Villa Plot",
          config: "1,200 sq.ft",
          areaSqft: "1,200 sq.ft Plot",
          priceNote: "₹92 Lakhs Onwards",
          image: "/images/project-kanakapura-plots.jpg",
        },
        {
          title: "40x60 Corner Estate Plot",
          config: "2,400 sq.ft",
          areaSqft: "2,400 sq.ft Plot",
          priceNote: "₹1.85 Cr Onwards",
          image: "/images/project-kanakapura-plots.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/godrej-aranya-plots-kanakapura",
      nearbyLandmarks: JSON.stringify([
        { name: "Silk Institute Metro Station", category: "Metro", distance: "3.4 km" },
        { name: "Delhi Public School South", category: "School", distance: "4.1 km" },
        { name: "NICE Road Kanakapura Junction", category: "Transit", distance: "4.8 km" },
        { name: "Sagar Hospitals", category: "Hospital", distance: "8.2 km" },
      ]),
      isFeatured: true,
      isLuxury: false,
      isInvestmentPick: true,
      homepageOrder: 5,
      publishStatus: "PUBLISHED",
      seoTitle: "Godrej Aranya Plots Kanakapura Road | RERA Villa Plots Bengaluru",
      seoDescription:
        "Explore RERA-approved residential plots near Silk Institute Metro at Godrej Aranya, Kanakapura Road, South Bengaluru.",
    },
    {
      title: "Godrej Meridian Thanisandra",
      slug: "godrej-meridian-thanisandra",
      builderId: builderMap["godrej-properties"],
      cityId: bangalore.id,
      localityId: localityMap["thanisandra"],
      address: "Thanisandra Main Road, North Bengaluru 560077",
      latitude: 13.0684,
      longitude: 77.6331,
      description:
        "Pre-launch boutique luxury residences 8 minutes from Manyata Tech Park, crafted around a 2-acre central forest park with private work-from-home pods.",
      highlights: JSON.stringify([
        "2-acre central urban forest & Miyawaki biodiversity park",
        "8 mins from Manyata Tech Park & Nagawara Metro Hub",
        "Limited 260 boutique units for low-density living",
        "Priority EOI window open with flexible milestone plans",
      ]),
      category: "APARTMENT",
      transactionType: "BUY",
      status: "PRE_LAUNCH",
      priceMinLakhs: 142,
      priceMaxLakhs: 235,
      priceDisplay: "₹1.42 Cr* – ₹2.35 Cr* (Indicative)",
      priceQualifier: "INDICATIVE",
      configurations: "2, 3 & 3.5 BHK",
      bhkTags: "2,3,3.5",
      areaMinSqft: 1420,
      areaMaxSqft: 2290,
      totalLandArea: "6.1 Acres",
      towersCount: 3,
      unitsCount: 260,
      furnishing: "UNFURNISHED",
      possessionDate: "Expected 2030 (Indicative)",
      reraNumber: null,
      reraStatus: "PENDING_VERIFICATION",
      reraSource: "Developer Pre-Launch Fact Sheet",
      reraLastChecked: new Date("2026-11-25"),
      amenities: JSON.stringify([
        "2-Acre Central Forest",
        "Heated Lap Pool",
        "WFH Executive Pods",
        "Sky Observatory",
        "EV Charging",
      ]),
      images: JSON.stringify([
        "/images/hero-luxury-residence.jpg",
        "/images/project-whitefield-towers.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "2 BHK Forest View",
          config: "2 BHK",
          areaSqft: "1,420 sq.ft (Indicative)",
          priceNote: "Indicative ₹1.42 Cr*",
          image: "/images/hero-luxury-residence.jpg",
        },
        {
          title: "3.5 BHK Corner Residence",
          config: "3.5 BHK",
          areaSqft: "2,290 sq.ft (Indicative)",
          priceNote: "Indicative ₹2.35 Cr*",
          image: "/images/interior-luxury-living.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/godrej-meridian-thanisandra",
      nearbyLandmarks: JSON.stringify([
        { name: "Manyata Tech Park", category: "IT Park", distance: "3.8 km" },
        { name: "Nagawara Metro Interchange", category: "Metro", distance: "4.5 km" },
        { name: "Bhartiya Mall of Bengaluru", category: "Retail", distance: "2.4 km" },
      ]),
      isFeatured: true,
      isLuxury: true,
      isInvestmentPick: true,
      homepageOrder: 6,
      publishStatus: "PUBLISHED",
      seoTitle: "Godrej Meridian Thanisandra | Pre-Launch 2 & 3 BHK Flats North Bengaluru",
      seoDescription:
        "Register for pre-launch priority access at Godrej Meridian Thanisandra near Manyata Tech Park, Bengaluru.",
    },
    {
      title: "Sattva Orris Commercial Plaza",
      slug: "sattva-orris-commercial-whitefield-orr",
      builderId: builderMap["sattva-group"],
      cityId: bangalore.id,
      localityId: localityMap["varthur"],
      address: "Whitefield–Sarjapur Outer Ring Corridor, Varthur, Bengaluru 560087",
      latitude: 12.9462,
      longitude: 77.7341,
      description:
        "LEED Gold Grade-A boutique office suites and high-street retail spaces positioned between Whitefield ITPL and Sarjapur ORR.",
      highlights: JSON.stringify([
        "Grade-A institutional office suites & ground-floor retail",
        "High visibility frontage serving Whitefield & Varthur catchments",
        "Double-height travertine stone lobby & destination-controlled lifts",
      ]),
      category: "COMMERCIAL",
      transactionType: "BUY",
      status: "UNDER_CONSTRUCTION",
      priceMinLakhs: 145,
      priceMaxLakhs: 480,
      priceDisplay: "₹1.45 Cr – ₹4.80 Cr",
      priceQualifier: "CONFIRMED",
      configurations: "Office Suites & Retail Showrooms",
      bhkTags: "COMMERCIAL",
      areaMinSqft: 1150,
      areaMaxSqft: 3800,
      totalLandArea: "4.2 Acres",
      towersCount: 2,
      unitsCount: 165,
      furnishing: "UNFURNISHED",
      possessionDate: "Sep 2028",
      reraNumber: "PRM/KA/RERA/1251/446/PR/260218/007419",
      reraStatus: "VERIFIED",
      reraSource: "Karnataka RERA Official Portal",
      reraLastChecked: new Date("2026-11-21"),
      amenities: JSON.stringify([
        "LEED Gold Certified",
        "100% DG Power Backup",
        "Multi-Level Basement Parking",
        "Executive Food Court",
        "EV Fleet Charging",
      ]),
      images: JSON.stringify([
        "/images/project-bengaluru-commercial.jpg",
        "/images/project-whitefield-towers.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "Boutique Office Suite",
          config: "Office",
          areaSqft: "1,150 sq.ft",
          priceNote: "₹1.45 Cr Onwards",
          image: "/images/project-bengaluru-commercial.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/sattva-orris-commercial-whitefield-orr",
      nearbyLandmarks: JSON.stringify([
        { name: "Prestige Technostar", category: "IT Park", distance: "2.4 km" },
        { name: "Manipal Hospital Varthur", category: "Hospital", distance: "2.0 km" },
        { name: "Hope Farm Metro", category: "Metro", distance: "4.6 km" },
      ]),
      isFeatured: false,
      isLuxury: true,
      isInvestmentPick: true,
      homepageOrder: 7,
      publishStatus: "PUBLISHED",
      seoTitle: "Sattva Orris Commercial Plaza Varthur | Grade-A Offices Bengaluru",
      seoDescription:
        "Invest in Karnataka RERA-verified Grade-A office suites and retail showrooms between Whitefield and Sarjapur Road, Bengaluru.",
    },
    {
      title: "Prestige Lakeside Gardens Yelahanka",
      slug: "prestige-lakeside-gardens-yelahanka",
      builderId: builderMap["prestige-group"],
      cityId: bangalore.id,
      localityId: localityMap["yelahanka"],
      address: "Doddaballapur Road, Near Yelahanka Lake, North Bengaluru 560064",
      latitude: 13.1068,
      longitude: 77.5963,
      description:
        "Expansive gated family township offering 2, 2.5 & 3 BHK smart residences surrounded by heritage rain trees and 15 minutes from Manyata Tech Park.",
      highlights: JSON.stringify([
        "55,000 sq.ft multi-sport clubhouse & Olympic lap pool",
        "Walkable to leading North Bengaluru schools & malls",
        "IGBC Gold certified urban township",
      ]),
      category: "TOWNSHIP",
      transactionType: "BUY",
      status: "UNDER_CONSTRUCTION",
      priceMinLakhs: 108,
      priceMaxLakhs: 189,
      priceDisplay: "₹1.08 Cr – ₹1.89 Cr",
      priceQualifier: "CONFIRMED",
      configurations: "2, 2.5 & 3 BHK",
      bhkTags: "2,2.5,3",
      areaMinSqft: 1295,
      areaMaxSqft: 2140,
      totalLandArea: "16 Acres",
      towersCount: 6,
      unitsCount: 840,
      furnishing: "UNFURNISHED",
      possessionDate: "Mar 2028",
      reraNumber: "PRM/KA/RERA/1251/309/PR/250811/006210",
      reraStatus: "VERIFIED",
      reraSource: "Karnataka RERA Official Portal",
      reraLastChecked: new Date("2026-11-17"),
      amenities: JSON.stringify([
        "55,000 sq.ft Clubhouse",
        "Olympic Lap Pool",
        "Indoor Badminton Courts",
        "Skating Rink",
        "Creche & Medical Room",
        "Co-Working Lounge",
      ]),
      images: JSON.stringify([
        "/images/project-sarjapur-enclave.jpg",
        "/images/interior-luxury-living.jpg",
      ]),
      floorPlans: JSON.stringify([
        {
          title: "2 BHK Smart Family",
          config: "2 BHK",
          areaSqft: "1,295 sq.ft SBA",
          priceNote: "₹1.08 Cr Onwards",
          image: "/images/project-sarjapur-enclave.jpg",
        },
        {
          title: "3 BHK Corner Grand",
          config: "3 BHK",
          areaSqft: "2,140 sq.ft SBA",
          priceNote: "₹1.89 Cr Onwards",
          image: "/images/interior-luxury-living.jpg",
        },
      ]),
      brochureUrl: "/api/brochure/prestige-lakeside-gardens-yelahanka",
      nearbyLandmarks: JSON.stringify([
        { name: "Canadian International School", category: "School", distance: "2.2 km" },
        { name: "Galleria Mall Yelahanka", category: "Retail", distance: "1.9 km" },
        { name: "Manyata Tech Park", category: "IT Park", distance: "11.0 km" },
      ]),
      isFeatured: false,
      isLuxury: false,
      isInvestmentPick: true,
      homepageOrder: 8,
      publishStatus: "PUBLISHED",
      seoTitle: "Prestige Lakeside Gardens Yelahanka | 2 & 3 BHK Flats North Bengaluru",
      seoDescription:
        "Discover 2, 2.5 & 3 BHK gated apartments in Yelahanka, North Bengaluru. Karnataka RERA verified listings with Moksha Realty.",
    },
  ];

  const projectMap: Record<string, string> = {};
  for (const p of projectsData) {
    const rec = await prisma.project.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    });
    projectMap[p.slug] = rec.id;
  }

  // 6. Individual Bengaluru Properties (Resale, Rental, Commercial Lease)
  const propertiesData = [
    {
      title: "Corner 3 BHK Penthouse — Hebbal Lake Facing",
      slug: "resale-3bhk-hebbal-lake-facing",
      projectId: projectMap["brigade-horizon-hebbal"],
      cityId: bangalore.id,
      localityId: localityMap["hebbal"],
      address: "Tower B, 18th Floor, Bellary Road, Hebbal, Bengaluru",
      transactionType: "BUY",
      propertyType: "APARTMENT",
      bhk: "3",
      areaSqft: 2180,
      priceLakhs: 258,
      priceDisplay: "₹2.58 Cr",
      priceQualifier: "CONFIRMED",
      furnishing: "SEMI_FURNISHED",
      floorNumber: "18 of 22",
      facing: "East",
      description:
        "Meticulously maintained owner-resale 3 BHK residence with Italian marble flooring in the living room, modular kitchen, and 2 covered basement parkings.",
      images: JSON.stringify(["/images/interior-luxury-living.jpg", "/images/project-hebbal-penthouse.jpg"]),
      reraNumber: "PRM/KA/RERA/1251/309/PR/210315/004012",
      reraStatus: "VERIFIED",
      isFeatured: true,
      publishStatus: "PUBLISHED",
    },
    {
      title: "Furnished 3 BHK Executive Rental — Whitefield ITPL",
      slug: "rent-3bhk-furnished-whitefield-itpl",
      cityId: bangalore.id,
      localityId: localityMap["whitefield"],
      address: "EPIP Zone, Whitefield, Bengaluru 560066",
      transactionType: "RENT",
      propertyType: "APARTMENT",
      bhk: "3",
      areaSqft: 1840,
      priceLakhs: 0.78,
      priceDisplay: "₹78,000 / month",
      priceQualifier: "CONFIRMED",
      furnishing: "FURNISHED",
      floorNumber: "9 of 16",
      facing: "North",
      description:
        "Fully furnished designer 3 BHK residence ideal for senior tech executives and expat families. Includes Bosch appliances, central AC, home office setup, and clubhouse access.",
      images: JSON.stringify(["/images/interior-luxury-living.jpg", "/images/project-whitefield-towers.jpg"]),
      reraStatus: "NOT_APPLICABLE",
      isFeatured: true,
      publishStatus: "PUBLISHED",
    },
    {
      title: "4 BHK Private Garden Villa — Sarjapur Road",
      slug: "resale-4bhk-villa-sarjapur-road",
      cityId: bangalore.id,
      localityId: localityMap["sarjapur-road"],
      address: "Near Greenwood High, Sarjapur Road, Bengaluru 560035",
      transactionType: "BUY",
      propertyType: "VILLA",
      bhk: "4",
      areaSqft: 3350,
      priceLakhs: 385,
      priceDisplay: "₹3.85 Cr",
      priceQualifier: "CONFIRMED",
      furnishing: "SEMI_FURNISHED",
      floorNumber: "G + 2 Independent",
      facing: "East",
      description:
        "Exclusive gated villa with a 900 sq.ft private lawn, double-height dining atrium, home theatre room, and full A-Khata documentation verified by Moksha Legal.",
      images: JSON.stringify(["/images/project-devanahalli-villas.jpg", "/images/interior-luxury-living.jpg"]),
      reraStatus: "NOT_APPLICABLE",
      isFeatured: true,
      publishStatus: "PUBLISHED",
    },
    {
      title: "Grade-A Plug & Play Office Floor — Whitefield EPIP",
      slug: "lease-office-whitefield-epip-bengaluru",
      cityId: bangalore.id,
      localityId: localityMap["whitefield"],
      address: "EPIP Zone, Near Hope Farm Metro, Whitefield, Bengaluru 560066",
      transactionType: "LEASE",
      propertyType: "OFFICE",
      bhk: null,
      areaSqft: 4200,
      priceLakhs: 3.57,
      priceDisplay: "₹3.57 Lakhs / month (₹85/sq.ft)",
      priceQualifier: "CONFIRMED",
      furnishing: "FURNISHED",
      floorNumber: "6 of 14",
      facing: "North-East",
      description:
        "Plug-and-play corporate office suite with 48 workstations, 2 executive cabins, 12-seater boardroom, server room, and 4 reserved car parks.",
      images: JSON.stringify(["/images/project-bengaluru-commercial.jpg"]),
      reraStatus: "NOT_APPLICABLE",
      isFeatured: true,
      publishStatus: "PUBLISHED",
    },
    {
      title: "Independent Boutique House (40x60) — Kanakapura Road",
      slug: "buy-independent-house-kanakapura-road",
      cityId: bangalore.id,
      localityId: localityMap["kanakapura-road"],
      address: "JP Nagar 9th Phase / Kanakapura Corridor, Bengaluru 560062",
      transactionType: "BUY",
      propertyType: "INDEPENDENT_HOUSE",
      bhk: "4+",
      areaSqft: 3800,
      priceLakhs: 295,
      priceDisplay: "₹2.95 Cr",
      priceQualifier: "CONFIRMED",
      furnishing: "SEMI_FURNISHED",
      floorNumber: "Triplex",
      facing: "North",
      description:
        "Bespoke architectural triplex built on a 2,400 sq.ft BDA-approved plot with private elevator provision, solar rooftop, and walking distance to Green Line Metro.",
      images: JSON.stringify(["/images/project-kanakapura-plots.jpg", "/images/interior-luxury-living.jpg"]),
      reraStatus: "NOT_APPLICABLE",
      isFeatured: false,
      publishStatus: "PUBLISHED",
    },
  ];

  for (const prop of propertiesData) {
    await prisma.property.upsert({
      where: { slug: prop.slug },
      update: prop,
      create: prop,
    });
  }

  // 7. Bengaluru-Only SEO Editorial Guides
  const blogsData = [
    {
      title: "Top Upcoming & Pre-Launch Luxury Projects in Bengaluru for 2027",
      slug: "upcoming-pre-launch-luxury-projects-bengaluru-2027",
      category: "Upcoming projects in Bengaluru",
      excerpt:
        "A micro-market breakdown of Whitefield, Sarjapur Road, and North Bengaluru pre-launch corridors, pricing benchmarks, and how to evaluate Karnataka RERA status before booking.",
      content: `Bengaluru's residential market continues to reward buyers who enter high-infrastructure micro-markets early—provided due diligence comes first.

### 1. East Bengaluru: Whitefield & Varthur
With the operational Purple Line Metro connecting Kadugodi to Challaghatta, commute times to CBD and ITPL have dropped substantially. Tier-1 launches along Hope Farm and EPIP Zone now command ₹11,500–₹15,800 per sq.ft.

### 2. North Bengaluru: Hebbal, Thanisandra & Devanahalli
Anchored by Manyata Tech Park, the Airport Blue Line expansion, and the KIADB Aerospace Park, North Bengaluru remains the top pick for luxury villas and airport-corridor appreciation.

### 3. Pre-Launch Due Diligence Checklist
Before submitting an Expression of Interest (EOI), always confirm:
- **Indicative vs. Confirmed Pricing**: Pre-launch pricing is indicative and subject to RERA allotment.
- **Karnataka RERA Verification**: Never treat an agent's RERA number as a project's RERA number. Always wait for Karnataka RERA registration before signing binding sale agreements.
- **Builder Track Record**: Evaluate past delivery timelines and OC history.`,
      coverImage: "/images/project-whitefield-towers.jpg",
      authorName: "Neelima Gupta",
      readTimeMinutes: 6,
      isFeatured: true,
      seoTitle: "Upcoming & Pre-Launch Projects in Bengaluru 2027 | Moksha Realty Guide",
      seoDescription:
        "Explore the best upcoming and pre-launch luxury projects in Whitefield, Sarjapur, and Devanahalli with RERA verification tips from Neelima Gupta.",
    },
    {
      title: "Whitefield vs Sarjapur Road: Best Micro-Market to Buy a Home in Bangalore",
      slug: "whitefield-vs-sarjapur-road-bangalore-investment-guide",
      category: "Location & investment guides",
      excerpt:
        "Comparing Namma Metro connectivity, international schools, rental yields, and ₹/sq.ft appreciation across East Bengaluru's top two residential hubs.",
      content: `Homebuyers relocating to East Bengaluru frequently ask Moksha Realty whether to prioritize **Whitefield** or **Sarjapur Road**.

### Whitefield: Operational Metro & Mature Social Infrastructure
With Purple Line Metro stations at Kadugodi, Hope Farm, and Pattandur Agrahara, Whitefield offers immediate rail connectivity alongside Phoenix Marketcity, Manipal Hospital, and ITPL.

### Sarjapur Road: Integrated Townships & School Corridor
Sarjapur Road stands out for expansive family townships and proximity to Oakridge, Greenwood High, TISB, and Wipro SEZ / Outer Ring Road campuses.

### Advisory Verdict
Choose **Whitefield** if operational metro transit and ITPL proximity are top priorities; choose **Sarjapur Road** for spacious townships and school-belt family living.`,
      coverImage: "/images/project-sarjapur-enclave.jpg",
      authorName: "Neelima Gupta",
      readTimeMinutes: 5,
      isFeatured: true,
      seoTitle: "Whitefield vs Sarjapur Road Bengaluru Property Guide | Moksha Realty",
      seoDescription:
        "Compare Whitefield and Sarjapur Road in Bengaluru for luxury apartments, metro access, schools, and long-term ROI.",
    },
    {
      title: "How to Verify Karnataka RERA Numbers Before Buying a Home in Bengaluru",
      slug: "how-to-verify-karnataka-rera-registration-bangalore-guide",
      category: "RERA & property documentation awareness",
      excerpt:
        "Understand the difference between Agent RERA and Project RERA, how to verify Karnataka RERA filings, and red flags to avoid during pre-launch bookings.",
      content: `Transparency is the cornerstone of every consultation at Moksha Realty. Understanding Karnataka RERA documentation protects your family's largest financial commitment.

### Agent RERA vs. Project RERA
Every licensed real estate advisor holds an **Agent RERA Registration** (for example, Neelima Gupta's Karnataka Agent RERA is \`PRM/KA/RERA/1251/309/AG/250523/005815\`). However, an individual residential development must hold its **own Project RERA Number** issued by Karnataka RERA before public sale.

### 4 Steps to Verify Any Bangalore Project
1. Locate the exact Project RERA ID (e.g., \`PRM/KA/RERA/1251/...\`).
2. Cross-check approved floor plans, land title status, and promised completion date on the official Karnataka RERA portal.
3. Verify whether quoted prices are **indicative** (pre-launch) or **confirmed** (post-RERA allotment).
4. Review Mother Deed, Encumbrance Certificate (EC), and BBMP/BMRDA A-Khata classification with an independent property lawyer.`,
      coverImage: "/images/project-hebbal-penthouse.jpg",
      authorName: "Neelima Gupta",
      readTimeMinutes: 5,
      isFeatured: true,
      seoTitle: "How to Verify Karnataka RERA Number in Bengaluru | Moksha Realty",
      seoDescription:
        "Learn how to verify Karnataka RERA project registrations in Bangalore and distinguish Agent RERA from Project RERA.",
    },
    {
      title: "NRI Home Buying & Home Loan Guide for Bengaluru Properties",
      slug: "nri-home-buying-home-loan-guide-bengaluru",
      category: "Property buying and home-loan explainers",
      excerpt:
        "Everything overseas Indians need to know about NRE/NRO accounts, FEMA rules, Power of Attorney (GPA), home loan eligibility, and Bengaluru property management.",
      content: `Over 30% of our Bengaluru advisory clients live in the US, UK, UAE, and Singapore. Purchasing high-grade real estate in Bangalore remotely is seamless when structured properly.

### Key Pillars for NRI Buyers in Bengaluru
- **Permitted Properties**: NRIs/OCIs can freely purchase residential and commercial properties in Bengaluru via inward remittance or NRE/NRO/FCNR accounts.
- **Home Loan Eligibility**: Leading banks (SBI, HDFC, ICICI) finance up to 75%–80% of property value for salaried NRIs, typically for tenures up to 15–20 years.
- **Power of Attorney (PoA)**: If you cannot travel to Bengaluru for sub-registrar registration, a Special Power of Attorney attested by the Indian Embassy/Consulate allows a trusted relative to execute registration safely.
- **Post-Handover Stewardship**: Moksha Realty offers end-to-end snag inspection, interior execution, and corporate tenant management across Bengaluru.`,
      coverImage: "/images/interior-luxury-living.jpg",
      authorName: "Neelima Gupta",
      readTimeMinutes: 7,
      isFeatured: false,
      seoTitle: "NRI Guide to Buying Luxury Property & Home Loans in Bengaluru",
      seoDescription:
        "Complete NRI guide covering FEMA, NRE/NRO payments, home loans, Power of Attorney, and property management in Bengaluru.",
    },
    {
      title: "North Bengaluru Villa Corridors: Devanahalli vs Yelahanka Compared",
      slug: "north-bengaluru-villa-corridors-devanahalli-vs-yelahanka",
      category: "Builder & market updates",
      excerpt:
        "Why discerning families and senior leaders are choosing gated courtyard villas in Devanahalli and Yelahanka over congested city-center apartments.",
      content: `Post-2025 buyer preferences in Bengaluru have decisively shifted toward wellness, larger private decks, and low-density living. North Bengaluru leads this villa renaissance.

### Devanahalli & IVC Road
Offers expansive 20–50 acre villa estates by Sobha, Prestige, and Brigade with superior long-term capital growth driven by the Airport Blue Line Metro and Aerospace SEZ.

### Yelahanka & Hebbal
Ideal for families prioritizing immediate social infrastructure—established international schools, Aster CMI Hospital, and quick access to CBD and Manyata Tech Park.`,
      coverImage: "/images/project-devanahalli-villas.jpg",
      authorName: "Neelima Gupta",
      readTimeMinutes: 4,
      isFeatured: false,
      seoTitle: "Devanahalli vs Yelahanka Luxury Villas Comparison | Moksha Realty",
      seoDescription:
        "Compare luxury villa investments in Devanahalli and Yelahanka, North Bengaluru with insights from Neelima Gupta.",
    },
    {
      title: "Designing a Timeless Luxury Home in Bengaluru: Warm Minimalism",
      slug: "designing-timeless-luxury-home-warm-minimalism-bengaluru",
      category: "Property buying and home-loan explainers",
      excerpt:
        "How travertine stone, fluted walnut, Vastu flow, and concealed architectural lighting elevate both daily living and resale value in Bangalore homes.",
      content: `True luxury interiors whisper rather than shout. At Moksha Realty's Interior Advisory desk in Bengaluru, we help homeowners transition from bare-shell handover to curated residences.

### 3 Principles We Swear By
1. **Material Honesty**: Natural travertine, matte brass hardware, and warm walnut veneers age gracefully in Bengaluru's pleasant climate.
2. **Spatial & Vastu Harmony**: Maximizing cross-ventilation, north-east morning light, and clutter-free storage walls.
3. **Layered Lighting**: Warm 2700K–3000K cove and pendant lighting transforms evening ambiance.`,
      coverImage: "/images/interior-luxury-living.jpg",
      authorName: "Neelima Gupta",
      readTimeMinutes: 4,
      isFeatured: false,
      seoTitle: "Luxury Home Interior Design in Bengaluru | Moksha Realty",
      seoDescription:
        "Explore warm minimalist luxury interior design ideas and turnkey execution services by Moksha Realty in Bengaluru.",
    },
  ];

  for (const post of blogsData) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: post,
      create: post,
    });
  }

  // 8. Bengaluru Testimonials (reset to ensure zero non-Bengaluru testimonials)
  await prisma.testimonial.deleteMany();
  await prisma.testimonial.createMany({
    data: [
      {
        clientName: "Vikram & Ananya Deshmukh",
        clientRole: "VP Engineering, Whitefield",
        city: "Bengaluru",
        projectName: "Prestige Pinewood Crest",
        quote:
          "Neelima never pushed a single project. She walked us through Karnataka RERA filings, floor-plan sunlight angles, and negotiated an ideal east-facing 3.5 BHK for our family.",
        rating: 5,
        isFeatured: true,
      },
      {
        clientName: "Dr. Siddharth Kulkarni",
        clientRole: "NRI Investor, Bay Area (USA)",
        city: "Bengaluru",
        projectName: "Brigade Horizon Hebbal",
        quote:
          "Buying remotely from California felt effortless with Moksha Realty. From live video site tours in Hebbal to clear OC and RERA verification, every detail was transparent.",
        rating: 5,
        isFeatured: true,
      },
      {
        clientName: "Meenakshi & Karthik Rao",
        clientRole: "Founders, Indiranagar",
        city: "Bengaluru",
        projectName: "Sobha Sanctuary Devanahalli",
        quote:
          "After comparing three villa communities side-by-side with Neelima's legal and loan team, we finalized our Devanahalli courtyard villa and turnkey interiors seamlessly.",
        rating: 5,
        isFeatured: true,
      },
      {
        clientName: "Harish Malhotra",
        clientRole: "Senior Architect, Koramangala",
        city: "Bengaluru",
        projectName: "Godrej Aranya Plots Kanakapura",
        quote:
          "Rare to find a Bangalore realtor who genuinely distinguishes verified RERA facts from pre-launch speculation. Moksha Realty earned our complete trust.",
        rating: 5,
        isFeatured: true,
      },
    ],
  });

  // 9. Clean up any legacy Hyderabad records & re-seed Bengaluru CRM leads
  await prisma.lead.deleteMany({ where: { city: "Hyderabad" } });
  const existingLeads = await prisma.lead.count();
  if (existingLeads === 0) {
    const lead1 = await prisma.lead.create({
      data: {
        leadCode: "MR-2026-1001",
        name: "Raghavendra Prasad",
        phone: "+91 98451 22334",
        normalizedPhone: "9845122334",
        email: "raghav.prasad@example.com",
        city: "Bengaluru",
        preferredLocality: "Whitefield",
        budget: "₹1.8 Cr – ₹2.5 Cr",
        propertyType: "APARTMENT",
        bhk: "3.5 BHK",
        interestedProjectId: projectMap["prestige-pinewood-crest-whitefield"],
        interestedProjectName: "Prestige Pinewood Crest",
        buyingTimeline: "Within 3 Months",
        message: "Looking for higher floor 3.5 BHK east facing near Hope Farm metro.",
        source: "PROJECT_PAGE",
        sourcePage: "/projects/prestige-pinewood-crest-whitefield",
        status: "SITE_VISIT_SCHEDULED",
        assignedToId: salesManager.id,
        nextFollowUp: new Date(Date.now() + 86400000),
        lastInteraction: new Date(),
        notes: "Spoke on phone; prefers Saturday 11 AM site tour with family.",
        consentAccepted: true,
      },
    });

    const lead2 = await prisma.lead.create({
      data: {
        leadCode: "MR-2026-1002",
        name: "Sneha Vishwanath",
        phone: "+91 99001 55667",
        normalizedPhone: "9900155667",
        email: "sneha.v@example.com",
        city: "Bengaluru",
        preferredLocality: "Sarjapur Road",
        budget: "₹1.5 Cr – ₹2.2 Cr",
        propertyType: "APARTMENT",
        bhk: "3 BHK",
        interestedProjectId: projectMap["assetz-aurelia-sarjapur-road"],
        interestedProjectName: "Assetz Aurelia Sarjapur",
        buyingTimeline: "3 – 6 Months",
        message: "Interested in early EOI details and floor plans on Sarjapur Road.",
        source: "WHATSAPP_CTA",
        sourcePage: "/projects/assetz-aurelia-sarjapur-road",
        status: "QUALIFIED",
        assignedToId: neelima.id,
        nextFollowUp: new Date(Date.now() + 172800000),
        lastInteraction: new Date(),
        notes: "NRI buyer visiting Bengaluru next month. Shared indicative pre-launch deck.",
        consentAccepted: true,
      },
    });

    await prisma.lead.create({
      data: {
        leadCode: "MR-2026-1003",
        name: "Aditya Sharma",
        phone: "+91 98802 77881",
        normalizedPhone: "9880277881",
        email: "aditya.s@example.com",
        city: "Bengaluru",
        preferredLocality: "Devanahalli",
        budget: "₹3.5 Cr – ₹4.5 Cr",
        propertyType: "VILLA",
        bhk: "4 BHK",
        interestedProjectId: projectMap["sobha-sanctuary-devanahalli"],
        interestedProjectName: "Sobha Sanctuary Devanahalli",
        buyingTimeline: "Immediate",
        message: "Would like home loan comparison + villa brochure.",
        source: "SERVICE_HOME_LOANS",
        sourcePage: "/services/home-loans",
        status: "NEW",
        assignedToId: salesExec.id,
        consentAccepted: true,
      },
    });

    await prisma.leadActivity.createMany({
      data: [
        {
          leadId: lead1.id,
          userId: salesManager.id,
          activityType: "CALL",
          outcome: "Connected - Interested",
          notes: "Confirmed budget ₹2.2 Cr and preferred possession by 2029.",
          nextAction: "Conduct Whitefield site visit",
        },
        {
          leadId: lead2.id,
          userId: neelima.id,
          activityType: "WHATSAPP",
          outcome: "Sent Pre-Launch Dossier",
          notes: "Shared Sarjapur Road indicative floor plans with clear RERA pending disclaimer.",
          nextAction: "Schedule Zoom walkthrough",
        },
      ],
    });

    await prisma.siteVisit.create({
      data: {
        projectId: projectMap["prestige-pinewood-crest-whitefield"],
        projectName: "Prestige Pinewood Crest",
        leadId: lead1.id,
        customerName: "Raghavendra Prasad",
        customerPhone: "+91 98451 22334",
        scheduledAt: new Date(Date.now() + 86400000 * 2),
        assignedToId: salesManager.id,
        status: "SCHEDULED",
        nextStep: "Showcase 3.5 BHK mock-up unit & metro proximity.",
      },
    });
  }

  console.log("Bengaluru-only seed completed!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
