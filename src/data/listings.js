export const HOUSE_ID = "demo-agent";

const base = {
  ownerId: HOUSE_ID,
  purpose: "sale",
  verified: true,
  boosted: false,
  status: "active",
  amenities: "",
  institutions: "",
  size: "",
  lots: "",
  video: "",
  createdAt: "2025-08-28T09:00:00.000Z",
};

export const seedListings = [
  {
    ...base,
    id: "rayfield-duplex",
    kind: "house",
    title: "4-Bedroom Duplex",
    price: 70000000,
    location: "Rayfield Resort Road, Plateau State",
    bedrooms: 4,
    bathrooms: "",
    description:
      "A four-bedroom duplex on Rayfield Resort Road with a covered car port, stone-clad columns and a planted front garden.",
    images: ["/homes/rayfield.webp"],
    boosted: true,
  },
  {
    ...base,
    id: "gugurat-land",
    kind: "land",
    title: "3 Plots of Land",
    price: 3500000,
    location: "Gugurat Junction, Plateau State",
    lots: 3,
    description:
      "Three adjoining plots near Gugurat Junction. Open, level ground with green cover and clear views to the hills.",
    images: ["/homes/gugurat.webp"],
  },
  {
    ...base,
    id: "ecwa-self-contain",
    kind: "apartment",
    title: "Self-Contain Apartment",
    price: 5000000,
    location: "Behind ECWA Staff, Plateau State",
    bedrooms: 1,
    bathrooms: 1,
    description:
      "A self-contain apartment behind ECWA Staff, on a quiet residential street with a landscaped entrance.",
    images: ["/homes/ecwa.webp"],
  },
  {
    ...base,
    id: "executive-duplex",
    kind: "house",
    title: "Executive Duplex",
    price: 15000000,
    location: "Behind ECWA Staff, Plateau State",
    bedrooms: 2,
    bathrooms: 2,
    size: "1,200 sqft",
    description:
      "A two-bedroom duplex with wide balconies, a paved drive and room to park out front.",
    images: ["/homes/executive.webp"],
  },
  {
    ...base,
    id: "family-house",
    kind: "house",
    title: "Family House",
    price: 10000000,
    location: "Behind ECWA Staff, Plateau State",
    bedrooms: 2,
    bathrooms: 2,
    size: "1,200 sqft",
    description:
      "A two-bedroom family house with a bright, open living room and soft recessed lighting throughout.",
    images: ["/homes/living.webp"],
  },
  {
    ...base,
    id: "spacious-family-home",
    kind: "house",
    title: "Spacious Family Home",
    price: 20000000,
    location: "Behind ECWA Staff, Plateau State",
    bedrooms: 2,
    bathrooms: 2,
    size: "1,200 sqft",
    description:
      "A spacious two-bedroom home behind a private gate, with a stone feature wall and an upper terrace.",
    images: ["/homes/gate.webp"],
  },
];

export const demoOrders = [
  {
    id: "sample-1",
    listingId: "rayfield-duplex",
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+234 123 456 7890",
    message: "I would like to see the duplex this weekend.",
    status: "Process",
  },
  {
    id: "sample-2",
    listingId: "ecwa-self-contain",
    name: "Jane Smith",
    email: "jane.smith@example.com",
    phone: "+234 123 456 7891",
    message: "Is the apartment ready to move into?",
    status: "Completed",
  },
  {
    id: "sample-3",
    listingId: "spacious-family-home",
    name: "Samuel Johnson",
    email: "samuel.j@example.com",
    phone: "+234 123 456 7892",
    message: "Can I inspect the documents before a visit?",
    status: "Failed",
  },
];
