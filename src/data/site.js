export const CONTACT = {
  email: "hometrace@gmail.com",
  phone: "(234) 9483920192",
  tel: "+2349483920192",
};

export const PLANS = {
  basic: {
    name: "Basic",
    price: 0,
    blurb: "Free plan for getting started",
    limit: 5,
    boost: false,
    features: ["5 active listings"],
    missing: ["No priority placement"],
  },
  standard: {
    name: "Standard",
    price: 4000,
    blurb: "Best for active agents",
    limit: 20,
    boost: true,
    popular: true,
    features: ["Up to 20 active listings", "Priority in search results"],
    missing: [],
  },
  premium: {
    name: "Premium",
    price: 10000,
    blurb: "For top-tier visibility",
    limit: Infinity,
    boost: true,
    features: ["Unlimited listings", "Priority in search results"],
    missing: [],
  },
};

export const KINDS = { house: "House", apartment: "Apartment", land: "Land" };

export const FAQS = [
  {
    q: "What is HomeTrace?",
    a: "HomeTrace is a place to find houses, apartments and land to buy or rent. We check agents and properties so you can judge a home on its merits, not on whether it is real.",
  },
  {
    q: "Are all listings verified?",
    a: "Look for the Verified badge. It means our team has confirmed the details, inspected the documents and made sure the property exists. New listings show “Check pending” until that work is done.",
  },
  {
    q: "How do I contact an agent?",
    a: "Open a property and choose Request a viewing. Add your details and your message is prepared for our team, ready to send by email. You can also call us from the same page.",
  },
  {
    q: "What if I don't find a property I like?",
    a: "Save the homes that come close, then email us what you are looking for and where. Our support team will help you keep searching.",
  },
];
