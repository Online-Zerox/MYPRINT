export type Shop = {
  id: string;
  name: string;
  area: string;
  distance: string;
  distanceMeters?: number;
  rating: number;
  reviews: number;
  hours: string;
  bw: number;
  color: number;
  a3: number;
  doubleDiscount: number;
  binding: number;
  lamination: number;
  readyIn: string;
  readyInMinutes?: number;
  latitude?: number;
  longitude?: number;
  services?: string[];
  keywords?: string[];
  photoUrl?: string | null;
  isOpen?: boolean;
  acceptingOrders?: boolean;
  closingTime?: string | null;
  phone?: string;
};

export const demoShops: Shop[] = [
  {
    id: "campus-copy",
    name: "Campus Copy & Print",
    area: "Opp. Main Gate · Koramangala, Bengaluru",
    distance: "0.3 km",
    distanceMeters: 320,
    rating: 4.9,
    reviews: 284,
    hours: "Open until 10 pm",
    bw: 2,
    color: 8,
    a3: 16,
    doubleDiscount: 0.1,
    binding: 25,
    lamination: 20,
    readyIn: "10–15 min",
    readyInMinutes: 15,
    latitude: 12.9345,
    longitude: 77.6051,
    photoUrl: "https://images.unsplash.com/photo-1523726491678-bf852e717f6a?auto=format&fit=crop&w=480&q=70",
    services: ["Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding", "Spiral Binding", "Lamination", "A3 Print", "Passport Photo"],
    keywords: ["நகல்", "ஜெராக்ஸ்", "பிரிண்ட்"],
    isOpen: true,
    acceptingOrders: true,
    closingTime: "22:00"
  },
  {
    id: "paper-plane",
    name: "Paper Plane Prints",
    area: "Jyoti Nivas College Road · Koramangala, Bengaluru",
    distance: "0.8 km",
    distanceMeters: 780,
    rating: 4.8,
    reviews: 156,
    hours: "Open until 9 pm",
    bw: 2,
    color: 10,
    a3: 20,
    doubleDiscount: 0.1,
    binding: 25,
    lamination: 20,
    readyIn: "15–20 min",
    readyInMinutes: 20,
    latitude: 12.9352,
    longitude: 77.607,
    photoUrl: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=480&q=70",
    services: ["Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding", "Spiral Binding", "A3 Print", "Project Printing"],
    keywords: ["நகல்", "ஜெராக்ஸ்"],
    isOpen: true,
    acceptingOrders: true,
    closingTime: "21:00"
  },
  {
    id: "quickcopy",
    name: "QuickCopy Centre",
    area: "Forum Mall Junction · Koramangala, Bengaluru",
    distance: "1.2 km",
    distanceMeters: 1200,
    rating: 4.7,
    reviews: 98,
    hours: "Open until 11 pm",
    bw: 1.5,
    color: 7,
    a3: 15,
    doubleDiscount: 0.1,
    binding: 25,
    lamination: 20,
    readyIn: "20–25 min",
    readyInMinutes: 25,
    latitude: 12.9349,
    longitude: 77.6100,
    photoUrl: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=480&q=70",
    services: ["Xerox", "Photocopy", "Black & White Print", "Colour Print", "Lamination", "A3 Print", "Passport Photo"],
    keywords: ["பிரிண்ட்", "நகல்"],
    isOpen: true,
    acceptingOrders: true,
    closingTime: "23:00"
  },
  {
    id: "bright-pages",
    name: "Bright Pages Studio",
    area: "5th Cross · Koramangala, Bengaluru",
    distance: "1.6 km",
    distanceMeters: 1600,
    rating: 4.6,
    reviews: 72,
    hours: "Open until 8 pm",
    bw: 1,
    color: 7,
    a3: 14,
    doubleDiscount: 0.1,
    binding: 20,
    lamination: 18,
    readyIn: "15–20 min",
    readyInMinutes: 20,
    latitude: 12.9288,
    longitude: 77.6285,
    services: ["Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding", "Spiral Binding", "Lamination", "A3 Print", "Project Printing"],
    keywords: ["ஜெராக்ஸ்", "பிரிண்ட்"],
    isOpen: true,
    acceptingOrders: true,
    closingTime: "20:00"
  },
  {
    id: "city-print-hub",
    name: "City Print Hub",
    area: "MG Road · Bengaluru",
    distance: "4.5 km",
    distanceMeters: 4500,
    rating: 4.5,
    reviews: 113,
    hours: "Open until 9 pm",
    bw: 2,
    color: 9,
    a3: 18,
    doubleDiscount: 0.1,
    binding: 30,
    lamination: 22,
    readyIn: "20–30 min",
    readyInMinutes: 30,
    latitude: 12.9755,
    longitude: 77.6068,
    services: ["Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding", "Spiral Binding", "Lamination", "A3 Print", "Passport Photo"],
    keywords: ["நகல்", "பிரிண்ட்"],
    isOpen: true,
    acceptingOrders: true,
    closingTime: "21:00"
  },
  {
    id: "sample-xerox-dharmapuri",
    name: "Sample Xerox",
    area: "Dharmapuri",
    distance: "0 km",
    rating: 0,
    reviews: 0,
    hours: "Open now",
    bw: 2,
    color: 8,
    a3: 0,
    doubleDiscount: 0,
    binding: 0,
    lamination: 0,
    readyIn: "30 min",
    latitude: 12.1211,
    longitude: 78.1582,
    services: ["Xerox", "Photocopy", "Black & White Print", "Colour Print"],
    isOpen: true,
    acceptingOrders: true,
    phone: "xxxxxxxxxx"
  },
  {
    id: "test-print-shop-coimbatore",
    name: "Test Print Shop",
    area: "Gandhipuram, Coimbatore",
    distance: "0 km",
    rating: 0,
    reviews: 0,
    hours: "Open now",
    bw: 2,
    color: 8,
    a3: 16,
    doubleDiscount: 0,
    binding: 0,
    lamination: 0,
    readyIn: "30 min",
    latitude: 11.0183,
    longitude: 76.9725,
    services: ["Xerox", "Photocopy", "Black & White Print", "Colour Print", "A3 Print"],
    isOpen: true,
    acceptingOrders: true,
    phone: "0000000000"
  }
];
