import { query, isDBConnected } from "../config/db.js";
import { cache } from "../utils/cache.js";

/**
 * Property Model (Data Layer)
 * Supports parameterized MySQL database operations with seamless in-memory fallback.
 */

let memoryProperties = [
    {
        "id": "charoli-pwc-miami",
        "slug": "pwc-miami",
        "title": "PWC Miami",
        "developer": "Pride Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹91 Lac - ₹2.96 Cr",
        "numericPrice": 9100000,
        "bhk": [
            2,
            3,
            4.5
        ],
        "area": "785-2260 sq.ft.",
        "status": "Under Construction",
        "possession": "27-Dec; 28-Dec",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://www.addressofchoice.com/aoc_assets/elevation/77423/1755334750_Miami_ele1_1.jpeg",
        "images": [
            "https://www.addressofchoice.com/aoc_assets/elevation/77423/1755334750_Miami_ele1_1.jpeg"
        ],
        "videoUrl": "",
        "description": "Premium residential property PWC Miami by Pride Group located in Charoli, Pune. Offering spacious 785-2260 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.993Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-pwc-boston",
        "slug": "pwc-boston",
        "title": "PWC Boston",
        "developer": "Pride Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹76 Lac",
        "numericPrice": 7600000,
        "bhk": [
            2
        ],
        "area": "673-726 sq.ft.",
        "status": "Under Construction",
        "possession": "Under Construction",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://i.imhvh.com/asset/img/project/boston_by_pride_world_city_1.jpg",
        "images": [
            "https://i.imhvh.com/asset/img/project/boston_by_pride_world_city_1.jpg"
        ],
        "videoUrl": "",
        "description": "Premium residential property PWC Boston by Pride Group located in Charoli, Pune. Offering spacious 673-726 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-pwc-wellington",
        "slug": "pwc-wellington",
        "title": "PWC Wellington",
        "developer": "Pride Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹1.18 Cr - ₹1.28 Cr",
        "numericPrice": 11800000,
        "bhk": [
            3
        ],
        "area": "1056-1156 sq.ft.",
        "status": "Under Construction",
        "possession": "26-Dec",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://im.proptiger.com/1/3237367/6/wellington-c-d-elevation-145925484.jpeg?height=768&width=1336",
        "images": [
            "https://im.proptiger.com/1/3237367/6/wellington-c-d-elevation-145925484.jpeg?height=768&width=1336"
        ],
        "videoUrl": "",
        "description": "Premium residential property PWC Wellington by Pride Group located in Charoli, Pune. Offering spacious 1056-1156 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-pwc-montreal",
        "slug": "pwc-montreal",
        "title": "PWC Montreal",
        "developer": "Pride Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹2.37 Cr",
        "numericPrice": 23700000,
        "bhk": [
            4
        ],
        "area": "1919-1949 sq.ft.",
        "status": "Under Construction",
        "possession": "27-Dec",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://static.squareyards.com/resources/images/pune/project-image/pride-world-city-montreal-project-project-large-image1-3573.jpg?aio=w-724%3Bh-350%3Bcrop%3B",
        "images": [
            "https://static.squareyards.com/resources/images/pune/project-image/pride-world-city-montreal-project-project-large-image1-3573.jpg?aio=w-724%3Bh-350%3Bcrop%3B"
        ],
        "videoUrl": "",
        "description": "Premium residential property PWC Montreal by Pride Group located in Charoli, Pune. Offering spacious 1919-1949 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-radiance",
        "slug": "radiance",
        "title": "Radiance",
        "developer": "Shridhar Associates",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹38.4 Lac - ₹63.45 Lac",
        "numericPrice": 3840000,
        "bhk": [
            1,
            2
        ],
        "area": "472-811 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-27",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://storage.googleapis.com/townplanmap.appspot.com/rera_projects/P52100077825/photo_1.jpg",
        "images": [
            "https://storage.googleapis.com/townplanmap.appspot.com/rera_projects/P52100077825/photo_1.jpg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Radiance by Shridhar Associates located in Charoli, Pune. Offering spacious 472-811 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-river-nest",
        "slug": "river-nest",
        "title": "River Nest",
        "developer": "Amarnath Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹52 Lac - ₹81 Lac",
        "numericPrice": 5200000,
        "bhk": [
            2,
            3
        ],
        "area": "635-945 sq.ft.",
        "status": "Under Construction",
        "possession": "Mar 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://www.beyondwalls.com/_next/image?q=75&url=https%3A%2F%2Fportalassets.beyondwalls.com%2Fproject-assets%2Friver-nest-building-a-wing-b%2Fgallery%2Fgallery-0%2FSr0mi4y20iSj4TfRdcAl5c0r2sTDJrko8mdQcFhE.webp&w=1920",
        "images": [
            "https://www.beyondwalls.com/_next/image?q=75&url=https%3A%2F%2Fportalassets.beyondwalls.com%2Fproject-assets%2Friver-nest-building-a-wing-b%2Fgallery%2Fgallery-0%2FSr0mi4y20iSj4TfRdcAl5c0r2sTDJrko8mdQcFhE.webp&w=1920"
        ],
        "videoUrl": "",
        "description": "Premium residential property River Nest by Amarnath Group located in Charoli, Pune. Offering spacious 635-945 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-radhe-anantam",
        "slug": "radhe-anantam",
        "title": "Radhe Anantam",
        "developer": "Radhe Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹72 Lac - ₹77 Lac",
        "numericPrice": 7200000,
        "bhk": [
            2,
            3
        ],
        "area": "687-1033 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Radhe Anantam by Radhe Group located in Charoli, Pune. Offering spacious 687-1033 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-kamalraj-akshardham",
        "slug": "kamalraj-akshardham",
        "title": "Kamalraj Akshardham",
        "developer": "Kamalraj Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹68 Lac - ₹1.69 Cr",
        "numericPrice": 6800000,
        "bhk": [
            2,
            2.5,
            3
        ],
        "area": "754-2152 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 26.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://www.kamalrajproperties.com/wp-content/uploads/2025/03/09-1-scaled.jpg",
        "images": [
            "https://www.kamalrajproperties.com/wp-content/uploads/2025/03/09-1-scaled.jpg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Kamalraj Akshardham by Kamalraj Group located in Charoli, Pune. Offering spacious 754-2152 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-topaz",
        "slug": "topaz",
        "title": "Topaz",
        "developer": "Aakar Realties",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹60 Lac - ₹92 Lac",
        "numericPrice": 6000000,
        "bhk": [
            2,
            3
        ],
        "area": "702-990 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 30.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://assets.zyrosite.com/tVe1h7wfLWdv4Yuk/screenshot-2026-03-11-at-6.57.30a-pm-t2HK0ILwxILsTOWp.png",
        "images": [
            "https://assets.zyrosite.com/tVe1h7wfLWdv4Yuk/screenshot-2026-03-11-at-6.57.30a-pm-t2HK0ILwxILsTOWp.png"
        ],
        "videoUrl": "",
        "description": "Premium residential property Topaz by Aakar Realties located in Charoli, Pune. Offering spacious 702-990 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-sai-ananta",
        "slug": "sai-ananta",
        "title": "Sai Ananta",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹76 Lac - ₹1.06 Cr",
        "numericPrice": 7600000,
        "bhk": [
            2,
            3
        ],
        "area": "850-1135 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 31.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://housing-images.n7net.in/4f2250e8/3c39c02d0b4d932dd17b53da4974423f/v0/large/shree_sai_ananta-charholi_budruk-pune-shree_venkateshwara_group.png",
        "images": [
            "https://housing-images.n7net.in/4f2250e8/3c39c02d0b4d932dd17b53da4974423f/v0/large/shree_sai_ananta-charholi_budruk-pune-shree_venkateshwara_group.png"
        ],
        "videoUrl": "",
        "description": "Premium residential property Sai Ananta by To be confirmed located in Charoli, Pune. Offering spacious 850-1135 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-shaligram-green-stone",
        "slug": "shaligram-green-stone",
        "title": "Shaligram Green Stone",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹78 Lac - ₹1.05 Cr",
        "numericPrice": 7800000,
        "bhk": [
            2,
            3
        ],
        "area": "800-1150 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-29",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Shaligram Green Stone by To be confirmed located in Charoli, Pune. Offering spacious 800-1150 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-pionner-lumina",
        "slug": "pionner-lumina",
        "title": "Pionner Lumina",
        "developer": "Charoli Landmark Developers",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹60 Lac - ₹74 Lac",
        "numericPrice": 6000000,
        "bhk": [
            2,
            3
        ],
        "area": "668-980 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Pionner Lumina by Charoli Landmark Developers located in Charoli, Pune. Offering spacious 668-980 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-keshav-tathastu-ii",
        "slug": "keshav-tathastu-ii",
        "title": "Keshav Tathastu II",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹48 Lac - ₹81 Lac",
        "numericPrice": 4800000,
        "bhk": [
            2,
            3
        ],
        "area": "670-1101 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 27.; Dec-27",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://housing-images.n7net.in/4f2250e8/cc6bb230edca9a8aafbbc3e0ba9bfc2d/v0/large/keshav_tathastu_phase_ii-charholi_budruk-pune-keshav_group.jpeg",
        "images": [
            "https://housing-images.n7net.in/4f2250e8/cc6bb230edca9a8aafbbc3e0ba9bfc2d/v0/large/keshav_tathastu_phase_ii-charholi_budruk-pune-keshav_group.jpeg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Keshav Tathastu II by To be confirmed located in Charoli, Pune. Offering spacious 670-1101 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-keshav-tathastu-iii",
        "slug": "keshav-tathastu-iii",
        "title": "Keshav Tathastu III",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹58 Lac - ₹84 Lac",
        "numericPrice": 5800000,
        "bhk": [
            2,
            3
        ],
        "area": "771-1135 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Keshav Tathastu III by To be confirmed located in Charoli, Pune. Offering spacious 771-1135 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-raahi-kasturi",
        "slug": "raahi-kasturi",
        "title": "Raahi Kasturi",
        "developer": "Raahi Properties",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹5 Lac - ₹55 Lac",
        "numericPrice": 500000,
        "bhk": [
            2,
            2.5
        ],
        "area": "629-706 sq.ft.",
        "status": "Under Construction",
        "possession": "June 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://dynamic.realestateindia.com/proj_images/project42412/proj_img-42412_1-770x400.jpeg",
        "images": [
            "https://dynamic.realestateindia.com/proj_images/project42412/proj_img-42412_1-770x400.jpeg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Raahi Kasturi by Raahi Properties located in Charoli, Pune. Offering spacious 629-706 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-river-breeza",
        "slug": "river-breeza",
        "title": "River Breeza",
        "developer": "N.K. Buildcon",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹53 Lac",
        "numericPrice": 5300000,
        "bhk": [
            2
        ],
        "area": "693 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 26.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property River Breeza by N.K. Buildcon located in Charoli, Pune. Offering spacious 693 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-prism-city-blue",
        "slug": "prism-city-blue",
        "title": "Prism City Blue",
        "developer": "Swastik Buildtech / Swastik Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹59 Lac - ₹1.18 Cr",
        "numericPrice": 5900000,
        "bhk": [
            2,
            4
        ],
        "area": "695-1375 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 29.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://prismcityblue.com/image/prism-city-blue-gallery-1.webp",
        "images": [
            "https://prismcityblue.com/image/prism-city-blue-gallery-1.webp"
        ],
        "videoUrl": "",
        "description": "Premium residential property Prism City Blue by Swastik Buildtech / Swastik Group located in Charoli, Pune. Offering spacious 695-1375 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-prism-city-sky-life",
        "slug": "prism-city-sky-life",
        "title": "Prism City Sky Life",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹72 Lac - ₹95 Lac",
        "numericPrice": 7200000,
        "bhk": [
            2,
            3,
            5
        ],
        "area": "772-1973 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 27.; Dec-28",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Prism City Sky Life by To be confirmed located in Charoli, Pune. Offering spacious 772-1973 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-bhosale-icon",
        "slug": "bhosale-icon",
        "title": "Bhosale Icon",
        "developer": "Bhosale Properties / Bhosale Housing",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹48 Lac - ₹49 Lac",
        "numericPrice": 4800000,
        "bhk": [
            2
        ],
        "area": "677-694 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 26.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://static.squareyards.com/resources/images/pune/project-image/bhosale-icon-project-project-large-image1-9624.jpg?aio=w-520%3Bh-260%3Bcrop%3B",
        "images": [
            "https://static.squareyards.com/resources/images/pune/project-image/bhosale-icon-project-project-large-image1-9624.jpg?aio=w-520%3Bh-260%3Bcrop%3B"
        ],
        "videoUrl": "",
        "description": "Premium residential property Bhosale Icon by Bhosale Properties / Bhosale Housing located in Charoli, Pune. Offering spacious 677-694 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-matoshree-aradhyam",
        "slug": "matoshree-aradhyam",
        "title": "Matoshree Aradhyam",
        "developer": "Matoshri Properties",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹44 Lac - ₹66 Lac",
        "numericPrice": 4400000,
        "bhk": [
            2,
            3
        ],
        "area": "631-906 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Matoshree Aradhyam by Matoshri Properties located in Charoli, Pune. Offering spacious 631-906 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-ved-krushnrang",
        "slug": "ved-krushnrang",
        "title": "Ved KrushnRang",
        "developer": "Krushnarang Realities",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹57 Lac - ₹69 Lac",
        "numericPrice": 5700000,
        "bhk": [
            2,
            3
        ],
        "area": "661-847 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://www.krushnarang.com/assets/img/ved/2.jpg",
        "images": [
            "https://www.krushnarang.com/assets/img/ved/2.jpg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Ved KrushnRang by Krushnarang Realities located in Charoli, Pune. Offering spacious 661-847 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-shubh-elara",
        "slug": "shubh-elara",
        "title": "Shubh Elara",
        "developer": "Shubh Matoshri Associates",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹55 Lac - ₹65 Lac",
        "numericPrice": 5500000,
        "bhk": [
            2,
            3
        ],
        "area": "658-783 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://static.squareyards.com/resources/images/pune/project-image/shubh-elara-project-apartment-exteriors1-7317.jpg?aio=w-300%3Bh-300%3Bfill%3B",
        "images": [
            "https://static.squareyards.com/resources/images/pune/project-image/shubh-elara-project-apartment-exteriors1-7317.jpg?aio=w-300%3Bh-300%3Bfill%3B"
        ],
        "videoUrl": "",
        "description": "Premium residential property Shubh Elara by Shubh Matoshri Associates located in Charoli, Pune. Offering spacious 658-783 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-rkl-shivpuram",
        "slug": "rkl-shivpuram",
        "title": "RKL Shivpuram",
        "developer": "Lunkad Vishwa Developers",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹57 Lac - ₹75 Lac",
        "numericPrice": 5700000,
        "bhk": [
            2,
            3
        ],
        "area": "611-935 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-27; Apr 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property RKL Shivpuram by Lunkad Vishwa Developers located in Charoli, Pune. Offering spacious 611-935 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-austin-tower",
        "slug": "austin-tower",
        "title": "Austin Tower",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹54 Lac - ₹70 Lac",
        "numericPrice": 5400000,
        "bhk": [
            2,
            3
        ],
        "area": "651-850 sq.ft.",
        "status": "Ready to Move",
        "possession": "RTM",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Ready to Move",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Austin Tower by To be confirmed located in Charoli, Pune. Offering spacious 651-850 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-santiago-genesis",
        "slug": "santiago-genesis",
        "title": "SANTIAGO GENESIS",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹66 Lac - ₹1.29 Cr",
        "numericPrice": 6600000,
        "bhk": [
            2,
            3,
            4
        ],
        "area": "712-1498 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 2027.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property SANTIAGO GENESIS by To be confirmed located in Charoli, Pune. Offering spacious 712-1498 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-marvel-mangalam",
        "slug": "marvel-mangalam",
        "title": "Marvel Mangalam",
        "developer": "D.R. Gavhane Legacy",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹47 Lac - ₹71 Lac",
        "numericPrice": 4700000,
        "bhk": [
            2,
            2.5,
            3
        ],
        "area": "647-973 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 2027.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://static.squareyards.com/resources/images/pune/project-image/dr-gavhane-destination-mangalam-marvel-project-project-large-image1-9785.jpg",
        "images": [
            "https://static.squareyards.com/resources/images/pune/project-image/dr-gavhane-destination-mangalam-marvel-project-project-large-image1-9785.jpg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Marvel Mangalam by D.R. Gavhane Legacy located in Charoli, Pune. Offering spacious 647-973 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-ivory-heights",
        "slug": "ivory-heights",
        "title": "Ivory Heights",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹48 Lac - ₹73 Lac",
        "numericPrice": 4800000,
        "bhk": [
            2,
            2.5,
            3
        ],
        "area": "617-890 sq.ft.",
        "status": "Under Construction",
        "possession": "June 27.; Dec 2026.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Ivory Heights by To be confirmed located in Charoli, Pune. Offering spacious 617-890 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-midas-city",
        "slug": "midas-city",
        "title": "Midas City",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹63 Lac - ₹97 Lac",
        "numericPrice": 6300000,
        "bhk": [
            2,
            2.5,
            3,
            4
        ],
        "area": "703-1153 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-30; Dec-29",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Midas City by To be confirmed located in Charoli, Pune. Offering spacious 703-1153 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-sankalp-hilife",
        "slug": "sankalp-hilife",
        "title": "Sankalp Hilife",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹64 Lac - ₹79 Lac",
        "numericPrice": 6400000,
        "bhk": [
            2,
            3
        ],
        "area": "716-937 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Sankalp Hilife by To be confirmed located in Charoli, Pune. Offering spacious 716-937 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-shilpkaar-heritage",
        "slug": "shilpkaar-heritage",
        "title": "Shilpkaar Heritage",
        "developer": "Shilpkaar Buildcon",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹82 Lac - ₹99 Lac",
        "numericPrice": 8200000,
        "bhk": [
            2,
            2.5,
            3
        ],
        "area": "827-1042 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 26.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://assets.nobroker.in/media/building/8a9fad8396000aed0196002765300a57/images/8a9fad8396000aed0196002765300a57_project_image_J3bHiQlECN1749204800739.jpg",
        "images": [
            "https://assets.nobroker.in/media/building/8a9fad8396000aed0196002765300a57/images/8a9fad8396000aed0196002765300a57_project_image_J3bHiQlECN1749204800739.jpg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Shilpkaar Heritage by Shilpkaar Buildcon located in Charoli, Pune. Offering spacious 827-1042 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-bhosale-galaxy",
        "slug": "bhosale-galaxy",
        "title": "Bhosale Galaxy",
        "developer": "Bhosale Properties / Bhosale Housing",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹46 Lac - ₹47 Lac",
        "numericPrice": 4600000,
        "bhk": [
            2
        ],
        "area": "605-617 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://housing-images.n7net.in/4f2250e8/ffbb4fa3c86be6ffcc155b5069e2f2ac/v0/large/bhosale_galaxy-charholi_budruk-pune-bhosale_properties_llp.jpeg",
        "images": [
            "https://housing-images.n7net.in/4f2250e8/ffbb4fa3c86be6ffcc155b5069e2f2ac/v0/large/bhosale_galaxy-charholi_budruk-pune-bhosale_properties_llp.jpeg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Bhosale Galaxy by Bhosale Properties / Bhosale Housing located in Charoli, Pune. Offering spacious 605-617 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-vision-24degree",
        "slug": "vision-24degree",
        "title": "Vision 24Degree",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹68 Lac - ₹1.33 Cr",
        "numericPrice": 6800000,
        "bhk": [
            2,
            2.5,
            3,
            4
        ],
        "area": "757-1510 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Vision 24Degree by To be confirmed located in Charoli, Pune. Offering spacious 757-1510 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-sankalp-sierra",
        "slug": "sankalp-sierra",
        "title": "Sankalp Sierra",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹82 Lac - ₹1.26 Cr",
        "numericPrice": 8200000,
        "bhk": [
            2,
            3,
            4
        ],
        "area": "870-1311 sq.ft.",
        "status": "Under Construction",
        "possession": "2028 Dec.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Sankalp Sierra by To be confirmed located in Charoli, Pune. Offering spacious 870-1311 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-mountain-crest",
        "slug": "mountain-crest",
        "title": "Mountain Crest",
        "developer": "Winsomesk Builders",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹1.04 Cr - ₹1.34 Cr",
        "numericPrice": 10400000,
        "bhk": [
            2,
            3
        ],
        "area": "832-1463 sq.ft.",
        "status": "Under Construction",
        "possession": "28-Dec; Jan-2025.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Mountain Crest by Winsomesk Builders located in Charoli, Pune. Offering spacious 832-1463 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-96-arrcade",
        "slug": "96-arrcade",
        "title": "96 Arrcade",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹47 Lac - ₹70 Lac",
        "numericPrice": 4700000,
        "bhk": [
            2,
            3
        ],
        "area": "654-922 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property 96 Arrcade by To be confirmed located in Charoli, Pune. Offering spacious 654-922 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-the-hallmark",
        "slug": "the-hallmark",
        "title": "THE Hallmark",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹66 Lac - ₹1 Cr",
        "numericPrice": 6600000,
        "bhk": [
            2,
            3
        ],
        "area": "760-1175 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 29.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property THE Hallmark by To be confirmed located in Charoli, Pune. Offering spacious 760-1175 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-infini-jagtap-city",
        "slug": "infini-jagtap-city",
        "title": "Infini Jagtap City",
        "developer": "Infini Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹73 Lac - ₹77 Lac",
        "numericPrice": 7300000,
        "bhk": [
            2,
            3
        ],
        "area": "764-977 sq.ft.",
        "status": "Under Construction",
        "possession": "July 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://somanirealtors.com/_next/image?q=75&url=https%3A%2F%2Fsomaninew.s3.ap-south-1.amazonaws.com%2Fimages%2F1758692764100_3.png&w=1920",
        "images": [
            "https://somanirealtors.com/_next/image?q=75&url=https%3A%2F%2Fsomaninew.s3.ap-south-1.amazonaws.com%2Fimages%2F1758692764100_3.png&w=1920"
        ],
        "videoUrl": "",
        "description": "Premium residential property Infini Jagtap City by Infini Group located in Charoli, Pune. Offering spacious 764-977 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-spring-valley",
        "slug": "spring-valley",
        "title": "Spring Valley",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹65 Lac - ₹78 Lac",
        "numericPrice": 6500000,
        "bhk": [
            2,
            3
        ],
        "area": "748-981 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 26.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Spring Valley by To be confirmed located in Charoli, Pune. Offering spacious 748-981 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-jefro-kingstown",
        "slug": "jefro-kingstown",
        "title": "JEFRO KINGSTOWN",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹60 Lac",
        "numericPrice": 6000000,
        "bhk": [
            2
        ],
        "area": "709 sq.ft.",
        "status": "Under Construction",
        "possession": "27-Oct",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property JEFRO KINGSTOWN by To be confirmed located in Charoli, Pune. Offering spacious 709 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-royal-keys",
        "slug": "royal-keys",
        "title": "ROYAL KEYS",
        "developer": "Keys Reality",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹52 Lac - ₹65 Lac",
        "numericPrice": 5200000,
        "bhk": [
            2,
            3
        ],
        "area": "709-886 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property ROYAL KEYS by Keys Reality located in Charoli, Pune. Offering spacious 709-886 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-marina-heights",
        "slug": "marina-heights",
        "title": "Marina Heights",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹47 Lac - ₹55.68 Lac",
        "numericPrice": 4700000,
        "bhk": [
            2
        ],
        "area": "614-725 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-26",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Marina Heights by To be confirmed located in Charoli, Pune. Offering spacious 614-725 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-skymount",
        "slug": "skymount",
        "title": "Skymount",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹64 Lac",
        "numericPrice": 6400000,
        "bhk": [
            2
        ],
        "area": "702 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Skymount by To be confirmed located in Charoli, Pune. Offering spacious 702 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-rajvi-evara",
        "slug": "rajvi-evara",
        "title": "Rajvi Evara",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹56 Lac - ₹75 Lac",
        "numericPrice": 5600000,
        "bhk": [
            2,
            3
        ],
        "area": "706-911 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Rajvi Evara by To be confirmed located in Charoli, Pune. Offering spacious 706-911 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-kk-maples",
        "slug": "kk-maples",
        "title": "KK Maples",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹56 Lac - ₹80 Lac",
        "numericPrice": 5600000,
        "bhk": [
            2,
            3
        ],
        "area": "672-943 sq.ft.",
        "status": "Under Construction",
        "possession": "May29.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property KK Maples by To be confirmed located in Charoli, Pune. Offering spacious 672-943 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-mountain-jewel",
        "slug": "mountain-jewel",
        "title": "Mountain Jewel",
        "developer": "GVMG Developers",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹92 Lac - ₹1.48 Cr",
        "numericPrice": 9200000,
        "bhk": [
            2,
            3
        ],
        "area": "1000-1700 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Mountain Jewel by GVMG Developers located in Charoli, Pune. Offering spacious 1000-1700 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-nandanvan",
        "slug": "nandanvan",
        "title": "Nandanvan",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹75 Lac",
        "numericPrice": 7500000,
        "bhk": [
            3
        ],
        "area": "968-983 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Nandanvan by To be confirmed located in Charoli, Pune. Offering spacious 968-983 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-prism-city-sky",
        "slug": "prism-city-sky",
        "title": "Prism City (Sky)",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹1.3 Cr - ₹10.7 Cr",
        "numericPrice": 13000000,
        "bhk": [
            3,
            4
        ],
        "area": "1129-1347 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-28",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Prism City (Sky) by To be confirmed located in Charoli, Pune. Offering spacious 1129-1347 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-radhe-shlok",
        "slug": "radhe-shlok",
        "title": "Radhe Shlok",
        "developer": "Shruti Realty",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹74 Lac - ₹76 Lac",
        "numericPrice": 7400000,
        "bhk": [
            3
        ],
        "area": "1016-1041 sq.ft.",
        "status": "Under Construction",
        "possession": "Sep 27.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Radhe Shlok by Shruti Realty located in Charoli, Pune. Offering spacious 1016-1041 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-prism-city-yellow",
        "slug": "prism-city-yellow",
        "title": "Prism City Yellow",
        "developer": "Swastik Buildtech / Swastik Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹77 Lac - ₹88 Lac",
        "numericPrice": 7700000,
        "bhk": [
            3
        ],
        "area": "891-1022 sq.ft.",
        "status": "Under Construction",
        "possession": "Mar 26.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://imgcdn.houssed.com/assets/Files/Projects/11245/Project%20Image/2297a727b813f6bc22ce7574db8da96b.webp",
        "images": [
            "https://imgcdn.houssed.com/assets/Files/Projects/11245/Project%20Image/2297a727b813f6bc22ce7574db8da96b.webp"
        ],
        "videoUrl": "",
        "description": "Premium residential property Prism City Yellow by Swastik Buildtech / Swastik Group located in Charoli, Pune. Offering spacious 891-1022 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-prism-city-green",
        "slug": "prism-city-green",
        "title": "Prism City Green",
        "developer": "Swastik Buildtech / Swastik Group",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹1.09 Cr - ₹1.21 Cr",
        "numericPrice": 10900000,
        "bhk": [
            3,
            4
        ],
        "area": "1262-1409 sq.ft.",
        "status": "Under Construction",
        "possession": "Mar 26.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://cityair.in/project/maharera/images/P52100053211/swastik-prism-city-green-project-tower-view9-8663.jpg",
        "images": [
            "https://cityair.in/project/maharera/images/P52100053211/swastik-prism-city-green-project-tower-view9-8663.jpg"
        ],
        "videoUrl": "",
        "description": "Premium residential property Prism City Green by Swastik Buildtech / Swastik Group located in Charoli, Pune. Offering spacious 1262-1409 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-skyways-pratham",
        "slug": "skyways-pratham",
        "title": "Skyways Pratham",
        "developer": "M/s Malhar Promoters and Land Developers",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹80 Lac",
        "numericPrice": 8000000,
        "bhk": [
            3
        ],
        "area": "999 sq.ft.",
        "status": "Under Construction",
        "possession": "26-Dec",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Skyways Pratham by M/s Malhar Promoters and Land Developers located in Charoli, Pune. Offering spacious 999 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-santiago-skymont",
        "slug": "santiago-skymont",
        "title": "Santiago Skymont",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹80 Lac",
        "numericPrice": 8000000,
        "bhk": [
            3
        ],
        "area": "903 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec 28.",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Santiago Skymont by To be confirmed located in Charoli, Pune. Offering spacious 903 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-prismcity-sky-duplex",
        "slug": "prismcity-sky-duplex",
        "title": "PrismCity(Sky Duplex)",
        "developer": "Charoli Landmark Developers",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Apartment",
        "purpose": "buy",
        "price": "₹1.84 Cr",
        "numericPrice": 18400000,
        "bhk": [
            4,
            5
        ],
        "area": "1884-1973 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-28",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property PrismCity(Sky Duplex) by Charoli Landmark Developers located in Charoli, Pune. Offering spacious 1884-1973 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-mari-gold",
        "slug": "mari-gold",
        "title": "Mari Gold",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Villa",
        "purpose": "buy",
        "price": "₹1.4 Cr",
        "numericPrice": 14000000,
        "bhk": [],
        "area": "1000 sq.ft.",
        "status": "Under Construction",
        "possession": "Dec-26",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Under Construction",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Mari Gold by To be confirmed located in Charoli, Pune. Offering spacious 1000 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    },
    {
        "id": "charoli-shivtirth-villas",
        "slug": "shivtirth-villas",
        "title": "Shivtirth Villas",
        "developer": "To be confirmed",
        "location": "Charoli, Pune",
        "locality": "Charoli",
        "city": "Pune",
        "propertyCategory": "residential",
        "propertyType": "Villa",
        "purpose": "buy",
        "price": "₹1.15 Cr",
        "numericPrice": 11500000,
        "bhk": [],
        "area": "1400 sq.ft.",
        "status": "Ready to Move",
        "possession": "RTM",
        "isNewLaunch": false,
        "isFeatured": false,
        "isTrending": false,
        "verified": true,
        "badge": "Ready to Move",
        "image": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        "images": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85"
        ],
        "videoUrl": "",
        "description": "Premium residential property Shivtirth Villas by To be confirmed located in Charoli, Pune. Offering spacious 1400 sq.ft. configurations with modern architecture.",
        "amenities": [
            "Clubhouse",
            "Children Play Area",
            "24/7 Security",
            "Gymnasium",
            "Landscape Gardens",
            "Power Backup",
            "Car Parking"
        ],
        "createdAt": "2026-11-28T10:55:14.995Z",
        "updatedAt": "2026-11-28T10:55:14.995Z"
    }
,
    {
            "id": "920",
            "slug": "laxmi-emerald-dhanori",
            "title": "Laxmi Emerald",
            "developer": "Laxmi Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹65.87 L - 79.96 L",
            "numericPrice": 6587000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "690 - 848 sq.ft.",
            "status": "Ready to Move",
            "possession": "Ready to Move",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "Ready Possession",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Laxmi Emerald is a premium residential enclave in Dhanori spread across 4 acres with 7 towers (2+10 stories). Offering ready-possession 2 BHK (690-694 sq.ft.) and 3 BHK (848 sq.ft.) residences designed with optimal ventilation, Vastu compliance, and zero brokerage advantage.",
            "amenities": [
                    "Clubhouse",
                    "Children's Play Area",
                    "Gym",
                    "Landscaped Gardens",
                    "Security",
                    "Power Backup",
                    "Parking",
                    "Lift"
            ],
            "floorPlans": [
                    {
                            "id": "laxmi-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Premium",
                            "config": "2 BHK Elegant Suite",
                            "carpetArea": 690,
                            "superArea": 920,
                            "balconyArea": 55,
                            "facing": "East Facing (Vastu)",
                            "price": "₹65.87 L - 67.35 L",
                            "priceLabel": "Starting from",
                            "description": "Thoughtfully planned 2 BHK residence with spacious master bedroom, living-dining balcony, and contemporary kitchen utility.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "16'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Children's Bedroom",
                                            "size": "10'6\" × 10'0\""
                                    },
                                    {
                                            "name": "Kitchen",
                                            "size": "9'0\" × 7'6\""
                                    }
                            ],
                            "tag": "Best Value"
                    },
                    {
                            "id": "laxmi-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Grande",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 848,
                            "superArea": 1130,
                            "balconyArea": 75,
                            "facing": "East Facing (Vastu)",
                            "price": "₹79.96 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK home featuring 3 expansive bedrooms, private balcony views, and premium modern fixtures.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "18'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "10'6\" × 10'0\""
                                    }
                            ],
                            "tag": "Family Choice"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.771Z"
    },
    {
            "id": "921",
            "slug": "yash-grecia-dhanori",
            "title": "Yash Grecia",
            "developer": "Yash Promoters & Builders",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹67 Lac - 74 Lac",
            "numericPrice": 6700000,
            "bhk": [
                    "2 BHK"
            ],
            "area": "653 - 722 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2026",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "New Launch",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Yash Grecia across 3.5 acres in Dhanori brings European-inspired architecture with 5 towers of 14 stories. Features boutique 2 BHK residences (653 - 722 sq.ft.) offering sunlit layouts, landscaped podiums, and seamless airport connectivity.",
            "amenities": [
                    "Swimming Pool",
                    "Gym",
                    "Jogging Track",
                    "Clubhouse",
                    "Security",
                    "Parking",
                    "Lift",
                    "Power Backup"
            ],
            "floorPlans": [
                    {
                            "id": "grecia-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Smart",
                            "config": "2 BHK Urban Suite",
                            "carpetArea": 653,
                            "superArea": 870,
                            "balconyArea": 50,
                            "facing": "North-East Facing",
                            "price": "₹67 Lac - 74 Lac",
                            "priceLabel": "Starting from",
                            "description": "Efficiently engineered 2 BHK layout optimizing every square foot for comfort and natural ventilation.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "15'6\" × 10'6\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "11'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Guest Bedroom",
                                            "size": "10'0\" × 10'0\""
                                    },
                                    {
                                            "name": "Kitchen",
                                            "size": "8'6\" × 7'0\""
                                    }
                            ],
                            "tag": "High Demand"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "922",
            "slug": "shriram-nysa-dhanori",
            "title": "Shriram Nysa",
            "developer": "Shriram Properties",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹71 Lac - 1.07 Cr",
            "numericPrice": 7100000,
            "bhk": [
                    "2 BHK"
            ],
            "area": "748 - 1,154 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2026",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Verified Project",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Shriram Nysa in Dhanori is set over 2 acres in a private G+13 storey tower. Features generous 2 BHK layouts from 748 sq.ft. standard suites to expansive 1,154 sq.ft. executive residences with modern amenities.",
            "amenities": [
                    "Clubhouse",
                    "Fitness Center",
                    "Children Play Area",
                    "Multipurpose Hall",
                    "CCTV Security",
                    "Rainwater Harvesting",
                    "Covered Parking"
            ],
            "floorPlans": [
                    {
                            "id": "nysa-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Standard",
                            "config": "2 BHK Urban Flat",
                            "carpetArea": 748,
                            "superArea": 995,
                            "balconyArea": 60,
                            "facing": "East Facing",
                            "price": "₹71 Lac - 1.07 Cr",
                            "priceLabel": "Starting from",
                            "description": "Well-ventilated 2 BHK home with 2 full bathrooms and scenic sit-out balcony.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Popular"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "923",
            "slug": "nivasa-enchante-dhanori",
            "title": "Nivasa Enchante",
            "developer": "Nivasa Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹60 Lac - 1.86 Cr",
            "numericPrice": 6000000,
            "bhk": [
                    "1.5 BHK",
                    "2 BHK",
                    "2.5 BHK",
                    "3 BHK"
            ],
            "area": "585 - 1,046 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2026",
            "isNewLaunch": true,
            "isFeatured": true,
            "isTrending": true,
            "verified": true,
            "badge": "Township Premiere",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Nivasa Enchante is a flagship 4.25-acre lifestyle community in Dhanori comprising 9 magnificent towers of 14 floors. Offering 1.5, 2, 2.5, and 3 BHK homes with resort-style podium amenities and scenic panoramic surrounds.",
            "amenities": [
                    "Grand Clubhouse",
                    "Infinity Edge Pool",
                    "Kids Water Park",
                    "Tennis Court",
                    "Jogging Path",
                    "Senior Citizen Park",
                    "24/7 Security"
            ],
            "floorPlans": [
                    {
                            "id": "enchante-1.5bhk",
                            "bhk": "1.5 BHK",
                            "bhkCategory": "1 BHK",
                            "name": "1.5 BHK Smart Studio",
                            "config": "1.5 BHK Urban Suite",
                            "carpetArea": 585,
                            "superArea": 780,
                            "balconyArea": 45,
                            "facing": "East Facing",
                            "price": "₹60 Lac",
                            "priceLabel": "Starting from",
                            "description": "Smart 1.5 BHK configuration with flexible work-from-home study nook.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "14'6\" × 10'6\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "11'0\" × 10'0\""
                                    },
                                    {
                                            "name": "Study Room",
                                            "size": "8'0\" × 7'6\""
                                    }
                            ],
                            "tag": "Smart Living"
                    },
                    {
                            "id": "enchante-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Comfort",
                            "config": "2 BHK Family Suite",
                            "carpetArea": 787,
                            "superArea": 1050,
                            "balconyArea": 65,
                            "facing": "North-East Facing",
                            "price": "₹81 Lac - 82.5 Lac",
                            "priceLabel": "Starting from",
                            "description": "Comfortable 2 BHK home with large bedrooms, dry balcony, and living sit-out.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "17'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Best Seller"
                    },
                    {
                            "id": "enchante-2.5bhk",
                            "bhk": "2.5 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2.5 BHK Plus",
                            "config": "2.5 BHK Luxury Home",
                            "carpetArea": 858,
                            "superArea": 1140,
                            "balconyArea": 70,
                            "facing": "East Facing",
                            "price": "₹91 Lac - 92 Lac",
                            "priceLabel": "Starting from",
                            "description": "Dedicated 2.5 BHK home featuring a spacious study / hobby room in addition to 2 large bedrooms.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "18'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Children's Room",
                                            "size": "11'0\" × 10'0\""
                                    },
                                    {
                                            "name": "Study Room",
                                            "size": "9'0\" × 8'0\""
                                    }
                            ],
                            "tag": "High Utility"
                    },
                    {
                            "id": "enchante-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Luxury",
                            "config": "3 BHK Grand Residence",
                            "carpetArea": 1039,
                            "superArea": 1390,
                            "balconyArea": 85,
                            "facing": "North Facing",
                            "price": "₹1.78 Cr - 1.86 Cr",
                            "priceLabel": "Starting from",
                            "description": "Premium 3 BHK residence with 3 expansive bedrooms, separate puja space, and double balcony.",
                            "rooms": [
                                    {
                                            "name": "Grand Living",
                                            "size": "20'0\" × 12'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Luxury"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "924",
            "slug": "shriram-skypark-dhanori",
            "title": "Shriram SkyPark",
            "developer": "Shriram Properties",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹62 Lac - 72 Lac",
            "numericPrice": 6200000,
            "bhk": [
                    "2 BHK",
                    "2.5 BHK"
            ],
            "area": "707 - 842 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2026",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Verified Listing",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Shriram SkyPark features 3 towers of 11 storeys in Dhanori. Offering comfortable 2 BHK (707-708 sq.ft.) and 2.5 BHK (842 sq.ft.) residences with sky lounges and scenic outlooks.",
            "amenities": [
                    "Rooftop Sky Lounge",
                    "Gym",
                    "Landscaped Court",
                    "Kids Play Zone",
                    "High Speed Lifts",
                    "Security"
            ],
            "floorPlans": [
                    {
                            "id": "skypark-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Comfort",
                            "config": "2 BHK Urban Suite",
                            "carpetArea": 707,
                            "superArea": 940,
                            "balconyArea": 55,
                            "facing": "East Facing",
                            "price": "₹62 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious 2 BHK home with separate living and dining zones.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "15'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "10'6\" × 10'0\""
                                    }
                            ],
                            "tag": "Value Pick"
                    },
                    {
                            "id": "skypark-2.5bhk",
                            "bhk": "2.5 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2.5 BHK Deluxe",
                            "config": "2.5 BHK Family Flat",
                            "carpetArea": 842,
                            "superArea": 1120,
                            "balconyArea": 65,
                            "facing": "North Facing",
                            "price": "₹72 Lac",
                            "priceLabel": "Starting from",
                            "description": "2.5 BHK layout offering a work-from-home room or prayer sanctuary.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "17'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    },
                                    {
                                            "name": "Study",
                                            "size": "8'6\" × 8'0\""
                                    }
                            ],
                            "tag": "Trending"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "925",
            "slug": "gulmohar-skypark-dhanori",
            "title": "Gulmohar SkyPark",
            "developer": "Gulmohar Development",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹65 Lac - 1.00 Cr",
            "numericPrice": 6500000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "641 - 1,049 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2028",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Under Construction",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Gulmohar SkyPark is a lush 6-acre gated development in Dhanori featuring 3 mid-rise towers of 12 storeys. Offers 2 BHK (641-675 sq.ft.) and 3 BHK (912-1049 sq.ft.) residences surrounded by manicured green lawns.",
            "amenities": [
                    "Swimming Pool",
                    "Clubhouse",
                    "Party Lawn",
                    "Gym",
                    "Jogging Track",
                    "Power Backup",
                    "Security"
            ],
            "floorPlans": [
                    {
                            "id": "gulmohar-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Smart",
                            "config": "2 BHK Residential Flat",
                            "carpetArea": 641,
                            "superArea": 855,
                            "balconyArea": 50,
                            "facing": "East Facing",
                            "price": "₹65 Lac - 68 Lac",
                            "priceLabel": "Starting from",
                            "description": "Efficient 2 BHK apartment with balcony and well-placed bathrooms.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "15'0\" × 10'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "11'6\" × 10'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "10'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Value"
                    },
                    {
                            "id": "gulmohar-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Premium",
                            "config": "3 BHK Grand Home",
                            "carpetArea": 912,
                            "superArea": 1215,
                            "balconyArea": 75,
                            "facing": "North-East Facing",
                            "price": "₹90 Lac - 1.00 Cr",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK home with 3 distinct bedrooms, sun-facing deck, and designer kitchen.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "18'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "13'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'6\" × 10'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "10'6\" × 10'0\""
                                    }
                            ],
                            "tag": "Family Home"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "926",
            "slug": "skyrise-sparkle-dhanori",
            "title": "Skyrise Sparkle",
            "developer": "Skyrise Properties",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹69 Lac - 70 Lac",
            "numericPrice": 6900000,
            "bhk": [
                    "2 BHK"
            ],
            "area": "696 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2025",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Possession Dec 2025",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Skyrise Sparkle offers boutique 2 BHK residences (696 sq.ft.) across 2 towers of 10 storeys on a 1-acre plot in Dhanori. Fast possession scheduled for Dec 2025.",
            "amenities": [
                    "Community Hall",
                    "Kids Play Area",
                    "Gym",
                    "Landscaped Garden",
                    "24/7 Security",
                    "Solar Water Heating"
            ],
            "floorPlans": [
                    {
                            "id": "sparkle-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Sparkle",
                            "config": "2 BHK Modern Residence",
                            "carpetArea": 696,
                            "superArea": 928,
                            "balconyArea": 50,
                            "facing": "East Facing",
                            "price": "₹69 Lac - 70 Lac",
                            "priceLabel": "Starting from",
                            "description": "Well-lit 2 BHK layout with cross-ventilation and attached terrace balcony.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "15'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Children Room",
                                            "size": "10'6\" × 10'0\""
                                    }
                            ],
                            "tag": "Fast Handover"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "927",
            "slug": "elite-platinum-dhanori",
            "title": "Elite Platinum",
            "developer": "Elite Landmarks",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹69 Lac - 1.38 Cr",
            "numericPrice": 6900000,
            "bhk": [
                    "2 BHK",
                    "3 BHK",
                    "4 BHK"
            ],
            "area": "692 - 1,540 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2027",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "Premium High-Rise",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Elite Platinum in Dhanori is a standalone luxury tower of 13 storeys on a 1-acre plot. Features versatile 2 BHK (692-849 sq.ft.), 3 BHK (952-1450 sq.ft.), and opulent 4 BHK (1540 sq.ft.) residences.",
            "amenities": [
                    "Grand Entrance Lobby",
                    "Rooftop Infinity Deck",
                    "Gymnasium",
                    "Kids Play Zone",
                    "CCTV Surveillance",
                    "Intercom",
                    "EV Charging Point"
            ],
            "floorPlans": [
                    {
                            "id": "elite-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Platinum",
                            "config": "2 BHK Luxury Suite",
                            "carpetArea": 692,
                            "superArea": 925,
                            "balconyArea": 55,
                            "facing": "East Facing",
                            "price": "₹69 Lac - 76.42 Lac",
                            "priceLabel": "Starting from",
                            "description": "Modern 2 BHK layout with options from 692 to 849 sq.ft.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Value"
                    },
                    {
                            "id": "elite-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Platinum",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 952,
                            "superArea": 1270,
                            "balconyArea": 75,
                            "facing": "North Facing",
                            "price": "₹85 Lac - 1.30 Cr",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK home with options from 952 to 1,450 sq.ft.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "18'6\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Spacious"
                    },
                    {
                            "id": "elite-4bhk",
                            "bhk": "4 BHK",
                            "bhkCategory": "4 BHK",
                            "name": "4 BHK Presidential",
                            "config": "4 BHK Grand Flat",
                            "carpetArea": 1540,
                            "superArea": 2050,
                            "balconyArea": 120,
                            "facing": "East Facing",
                            "price": "₹1.38 Cr",
                            "priceLabel": "Starting from",
                            "description": "Expansive 4 BHK residence with 4 master suites, double terrace decks, and private foyer.",
                            "rooms": [
                                    {
                                            "name": "Grand Living",
                                            "size": "22'0\" × 14'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "16'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Suite 2",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Suite 3",
                                            "size": "13'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Suite 4",
                                            "size": "12'0\" × 11'0\""
                                    }
                            ],
                            "tag": "Ultra Luxury"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "928",
            "slug": "metropolis-east-phase-ii-dhanori",
            "title": "Metropolis East Phase II",
            "developer": "Metropolis Developers",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹78 Lac - 82.64 Lac",
            "numericPrice": 7800000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "756 - 859 sq.ft.",
            "status": "Under Construction",
            "possession": "Mar 2026",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Possession Mar 2026",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Metropolis East Phase II spans 3.5 to 4 acres in Dhanori featuring 5 towers of B+G+12 storeys. Offers 2 BHK (756 sq.ft.) and 3 BHK (859 sq.ft.) residences delivering in March 2026.",
            "amenities": [
                    "Clubhouse",
                    "Fitness Center",
                    "Landscape Court",
                    "Kids Play Zone",
                    "Basement Parking",
                    "Security"
            ],
            "floorPlans": [
                    {
                            "id": "metro-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Executive",
                            "config": "2 BHK Modern Suite",
                            "carpetArea": 756,
                            "superArea": 1010,
                            "balconyArea": 60,
                            "facing": "East Facing",
                            "price": "₹78 Lac",
                            "priceLabel": "Starting from",
                            "description": "Executive 2 BHK with broad living hall and scenic private terrace.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "12'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Value"
                    },
                    {
                            "id": "metro-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Executive",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 859,
                            "superArea": 1145,
                            "balconyArea": 70,
                            "facing": "North-East Facing",
                            "price": "₹82.64 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK home engineered for comfortable family living.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "18'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'6\" × 10'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "10'6\" × 10'0\""
                                    }
                            ],
                            "tag": "Family Choice"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "929",
            "slug": "bramha-sky-city-dhanori",
            "title": "Bramha Sky City",
            "developer": "BramhaCorp",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹73.70 Lac - 90.03 Lac",
            "numericPrice": 7370000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "786 - 970 sq.ft.",
            "status": "Ready to Move",
            "possession": "Ready to Move",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "Ready Possession",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Bramha Sky City is a sprawling 15.5-acre mega integrated township in Dhanori with 16 majestic towers of 12 storeys. Offers ready 2 BHK (786-787 sq.ft.) and 3 BHK (970 sq.ft.) residences.",
            "amenities": [
                    "Olympic Sized Pool",
                    "Grand Clubhouse",
                    "Tennis Court",
                    "Cricket Pitch",
                    "Jogging Track",
                    "Gym",
                    "Landscaped Gardens",
                    "Security"
            ],
            "floorPlans": [
                    {
                            "id": "bramha-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK City Suite",
                            "config": "2 BHK Residential Flat",
                            "carpetArea": 786,
                            "superArea": 1050,
                            "balconyArea": 60,
                            "facing": "East Facing",
                            "price": "₹73.70 Lac - 73.76 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious ready-to-move 2 BHK with garden facing balcony.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Ready to Move"
                    },
                    {
                            "id": "bramha-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK City Suite",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 970,
                            "superArea": 1295,
                            "balconyArea": 80,
                            "facing": "North Facing",
                            "price": "₹90.03 Lac",
                            "priceLabel": "Starting from",
                            "description": "Lavish 3 BHK ready home inside a 15.5-acre township with full amenities.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "19'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Township Living"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "930",
            "slug": "mind-space-dhanori",
            "title": "Mind Space",
            "developer": "Mindspace Realty",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹76 Lac - 1.04 Cr",
            "numericPrice": 7600000,
            "bhk": [
                    "2 BHK",
                    "2.5 BHK",
                    "3 BHK"
            ],
            "area": "762 - 1,066 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2027",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Verified Project",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Mind Space in Dhanori features 2 towers of 13 floors on 1.29 acres. Offering 2 BHK (762-808 sq.ft.), 2.5 BHK (918-949 sq.ft.), and 3 BHK (989-1066 sq.ft.) residences.",
            "amenities": [
                    "Modern Clubhouse",
                    "Gymnasium",
                    "Kids Play Park",
                    "Senior Citizen Corner",
                    "24/7 Security",
                    "Covered Parking"
            ],
            "floorPlans": [
                    {
                            "id": "mindspace-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Comfort",
                            "config": "2 BHK Suite",
                            "carpetArea": 762,
                            "superArea": 1015,
                            "balconyArea": 55,
                            "facing": "East Facing",
                            "price": "₹76 Lac - 81 Lac",
                            "priceLabel": "Starting from",
                            "description": "Well-designed 2 BHK layout with sunlit rooms and cross-ventilation.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Value"
                    },
                    {
                            "id": "mindspace-2.5bhk",
                            "bhk": "2.5 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2.5 BHK Executive",
                            "config": "2.5 BHK Deluxe Suite",
                            "carpetArea": 918,
                            "superArea": 1225,
                            "balconyArea": 65,
                            "facing": "North Facing",
                            "price": "₹91 Lac - 94 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious 2.5 BHK home with extra study room.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "17'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'6\""
                                    },
                                    {
                                            "name": "Study",
                                            "size": "9'0\" × 8'0\""
                                    }
                            ],
                            "tag": "Utility"
                    },
                    {
                            "id": "mindspace-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Luxury",
                            "config": "3 BHK Grand Home",
                            "carpetArea": 989,
                            "superArea": 1320,
                            "balconyArea": 80,
                            "facing": "East Facing",
                            "price": "₹97 Lac - 1.04 Cr",
                            "priceLabel": "Starting from",
                            "description": "Generous 3 BHK layout with master deck and premium fittings.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "19'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "13'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Premium"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "931",
            "slug": "divine-garden-dhanori",
            "title": "Divine Garden",
            "developer": "Divine Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹81 Lac - 1.13 Cr",
            "numericPrice": 8100000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "812 - 1,080 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2026",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "16-Acre Township",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Divine Garden is a massive 16-acre residential community in Dhanori comprising 14 to 20 towers of B+G+10 storeys. Offers expansive 2 BHK (812-820 sq.ft.) and 3 BHK (992-1080 sq.ft.) residences.",
            "amenities": [
                    "Olympic Sized Pool",
                    "Clubhouse",
                    "Badminton Court",
                    "Amphitheatre",
                    "Jogging Track",
                    "Gym",
                    "Gardens",
                    "Security"
            ],
            "floorPlans": [
                    {
                            "id": "divine-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Garden Suite",
                            "config": "2 BHK Deluxe Suite",
                            "carpetArea": 812,
                            "superArea": 1085,
                            "balconyArea": 65,
                            "facing": "East Facing",
                            "price": "₹81 Lac - 84 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious 2 BHK home with large bedrooms and community lawn vistas.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "17'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'6\" × 10'6\""
                                    }
                            ],
                            "tag": "Spacious"
                    },
                    {
                            "id": "divine-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Grand Suite",
                            "config": "3 BHK Luxury Flat",
                            "carpetArea": 992,
                            "superArea": 1320,
                            "balconyArea": 80,
                            "facing": "North-East Facing",
                            "price": "₹1.01 Cr - 1.13 Cr",
                            "priceLabel": "Starting from",
                            "description": "Luxurious 3 BHK home inside a 16-acre garden township.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "19'6\" × 12'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Township Choice"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "932",
            "slug": "ganga-new-town-dhanori",
            "title": "Ganga New Town",
            "developer": "Goel Ganga Developments",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹87 Lac - 1.74 Cr",
            "numericPrice": 8700000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "828 - 1,654 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2027",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "15-Acre Community",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Ganga New Town is an upscale 15-acre community in Dhanori offering 4 high-rise towers of 12 floors. Features 2 BHK (828-853 sq.ft.), 3 BHK (1031-1099 sq.ft.), and signature 2 BHK Penthouse (1654 sq.ft.).",
            "amenities": [
                    "Infinity Pool",
                    "Clubhouse",
                    "Gymnasium",
                    "Multipurpose Court",
                    "Kids Play Area",
                    "Landscape Podium",
                    "Security"
            ],
            "floorPlans": [
                    {
                            "id": "ganga-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Deluxe",
                            "config": "2 BHK Premium Suite",
                            "carpetArea": 828,
                            "superArea": 1105,
                            "balconyArea": 65,
                            "facing": "East Facing",
                            "price": "₹87 Lac - 89 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious 2 BHK home with large sun deck and master bath.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "17'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'6\" × 10'6\""
                                    }
                            ],
                            "tag": "Best Seller"
                    },
                    {
                            "id": "ganga-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Grand",
                            "config": "3 BHK Luxury Suite",
                            "carpetArea": 1031,
                            "superArea": 1375,
                            "balconyArea": 80,
                            "facing": "North Facing",
                            "price": "₹1.15 Cr - 1.22 Cr",
                            "priceLabel": "Starting from",
                            "description": "Grand 3 BHK residence with expansive living and dining hall.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "20'0\" × 12'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Luxury"
                    },
                    {
                            "id": "ganga-penthouse",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Sky Penthouse",
                            "config": "2 BHK Sky Penthouse",
                            "carpetArea": 1654,
                            "superArea": 2200,
                            "balconyArea": 240,
                            "facing": "East Facing",
                            "price": "₹1.74 Cr",
                            "priceLabel": "Starting from",
                            "description": "Exclusive penthouse duplex with private sky terrace and panoramic city views.",
                            "rooms": [
                                    {
                                            "name": "Grand Foyer & Living",
                                            "size": "24'0\" × 14'0\""
                                    },
                                    {
                                            "name": "Master Sanctuary",
                                            "size": "16'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Sky Terrace",
                                            "size": "20'0\" × 12'0\""
                                    }
                            ],
                            "tag": "Exclusive Penthouse"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "933",
            "slug": "nyati-era-dhanori",
            "title": "Nyati Era",
            "developer": "Nyati Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹88 Lac - 1.32 Cr",
            "numericPrice": 8800000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "809 - 1,175 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2027",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "Nyati Quality",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Nyati Era brings Nyati Group's acclaimed construction quality to Dhanori across 8 acres with 18 towers of 13 floors. Features spacious 2 BHK (809-835 sq.ft.) and 3 BHK (1175 sq.ft.) residences.",
            "amenities": [
                    "Signature Clubhouse",
                    "Swimming Pool",
                    "Gym",
                    "Squash Court",
                    "Jogging Track",
                    "Multipurpose Hall",
                    "Security"
            ],
            "floorPlans": [
                    {
                            "id": "nyati-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Era Suite",
                            "config": "2 BHK Deluxe Suite",
                            "carpetArea": 809,
                            "superArea": 1080,
                            "balconyArea": 60,
                            "facing": "East Facing",
                            "price": "₹88 Lac - 90 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious 2 BHK home built with first-class engineering and fine finishes.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "17'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'6\" × 10'6\""
                                    }
                            ],
                            "tag": "High Quality"
                    },
                    {
                            "id": "nyati-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Era Grand",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 1175,
                            "superArea": 1565,
                            "balconyArea": 90,
                            "facing": "North-East Facing",
                            "price": "₹1.32 Cr",
                            "priceLabel": "Starting from",
                            "description": "Expansive 3 BHK home with 3 distinct bathrooms and double private decks.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "21'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "15'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'6\" × 10'6\""
                                    }
                            ],
                            "tag": "Flagship"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "934",
            "slug": "skyscape-dhanori",
            "title": "SkyScape",
            "developer": "SkyScape Infra",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹57 Lac - 90 Lac",
            "numericPrice": 5700000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "654 - 1,016 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2028",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Affordable Luxury",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "SkyScape in Dhanori offers attractive pricing starting from ₹57 Lac on a 1-acre plot with a 10-storey tower. Features 2 BHK (654-923 sq.ft.) and 3 BHK (1004-1016 sq.ft.) configurations.",
            "amenities": [
                    "Rooftop Gazebo",
                    "Gym",
                    "Kids Play Area",
                    "CCTV Security",
                    "Covered Parking",
                    "Lift with Backup"
            ],
            "floorPlans": [
                    {
                            "id": "skyscape-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Value",
                            "config": "2 BHK Urban Flat",
                            "carpetArea": 654,
                            "superArea": 870,
                            "balconyArea": 50,
                            "facing": "East Facing",
                            "price": "₹57 Lac - 81 Lac",
                            "priceLabel": "Starting from",
                            "description": "Smart 2 BHK apartment with balcony and open modular kitchen.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "15'0\" × 10'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "11'6\" × 10'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "10'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Value Pick"
                    },
                    {
                            "id": "skyscape-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Grand",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 1004,
                            "superArea": 1340,
                            "balconyArea": 75,
                            "facing": "North Facing",
                            "price": "₹88 Lac - 90 Lac",
                            "priceLabel": "Starting from",
                            "description": "Comfortable 3 BHK home with 3 bedrooms and scenic valley views.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "18'6\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "13'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 10'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "10'6\" × 10'0\""
                                    }
                            ],
                            "tag": "Family Home"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "935",
            "slug": "kohinoor-viva-pixel-dhanori",
            "title": "Kohinoor Viva Pixel",
            "developer": "Kohinoor Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹78 Lac - 1.27 Cr",
            "numericPrice": 7800000,
            "bhk": [
                    "2 BHK",
                    "2.5 BHK",
                    "3 BHK",
                    "4 BHK"
            ],
            "area": "780 - 1,280 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2026",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "Sada Sukhi Raho",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Kohinoor Viva Pixel (Ph I & II) across 4 acres in Dhanori delivers Kohinoor's 'Sada Sukhi Raho' philosophy in 6 towers of 15 floors. Offers 2 BHK (780-826 sq.ft.), 2.5 BHK (900 sq.ft.), 3 BHK (999-1115 sq.ft.), and 4 BHK (1280 sq.ft.) residences.",
            "amenities": [
                    "Swimming Pool",
                    "Grand Clubhouse",
                    "Indoor Badminton",
                    "Gym",
                    "Landscaped Podium",
                    "Jogging Track",
                    "24/7 Security"
            ],
            "floorPlans": [
                    {
                            "id": "viva-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Pixel",
                            "config": "2 BHK Suite",
                            "carpetArea": 780,
                            "superArea": 1040,
                            "balconyArea": 60,
                            "facing": "East Facing",
                            "price": "₹78 Lac - 80 Lac",
                            "priceLabel": "Starting from",
                            "description": "Smartly planned 2 BHK flat with broad living deck.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Popular"
                    },
                    {
                            "id": "viva-2.5bhk",
                            "bhk": "2.5 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2.5 BHK Pixel Plus",
                            "config": "2.5 BHK Suite",
                            "carpetArea": 900,
                            "superArea": 1200,
                            "balconyArea": 65,
                            "facing": "North-East Facing",
                            "price": "₹91 Lac",
                            "priceLabel": "Starting from",
                            "description": "Comfortable 2.5 BHK with dedicated study room.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "17'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'6\""
                                    },
                                    {
                                            "name": "Study Room",
                                            "size": "9'0\" × 8'0\""
                                    }
                            ],
                            "tag": "High Utility"
                    },
                    {
                            "id": "viva-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Pixel Grande",
                            "config": "3 BHK Family Flat",
                            "carpetArea": 999,
                            "superArea": 1330,
                            "balconyArea": 80,
                            "facing": "East Facing",
                            "price": "₹99 Lac - 1.11 Cr",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK home with 3 bedrooms and open deck.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "19'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Spacious"
                    },
                    {
                            "id": "viva-4bhk",
                            "bhk": "4 BHK",
                            "bhkCategory": "4 BHK",
                            "name": "4 BHK Presidential",
                            "config": "4 BHK Luxury Suite",
                            "carpetArea": 1280,
                            "superArea": 1710,
                            "balconyArea": 105,
                            "facing": "North Facing",
                            "price": "₹1.27 Cr",
                            "priceLabel": "Starting from",
                            "description": "Lavish 4 BHK residence offering premium finishes and panoramic airport corridor vistas.",
                            "rooms": [
                                    {
                                            "name": "Grand Living",
                                            "size": "21'0\" × 13'6\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "15'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "13'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 4",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Luxury"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "936",
            "slug": "shreeram-euphoria-dhanori",
            "title": "Shreeram Euphoria",
            "developer": "Shreeram Developers",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹78 Lac - 1.10 Cr",
            "numericPrice": 7800000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "761 - 1,081 sq.ft.",
            "status": "Ready to Move",
            "possession": "Ready to Move",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Ready Possession",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Shreeram Euphoria in Dhanori offers ready-possession 2 BHK (761-835 sq.ft.) and 3 BHK (1022-1081 sq.ft.) homes across 2 low-density towers of G+9 floors on 1.5 acres.",
            "amenities": [
                    "Clubhouse",
                    "Gym",
                    "Children Play Park",
                    "Power Backup",
                    "Security",
                    "Intercom",
                    "Car Parking"
            ],
            "floorPlans": [
                    {
                            "id": "euphoria-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Ready",
                            "config": "2 BHK Modern Suite",
                            "carpetArea": 761,
                            "superArea": 1015,
                            "balconyArea": 60,
                            "facing": "East Facing",
                            "price": "₹78 Lac - 85 Lac",
                            "priceLabel": "Starting from",
                            "description": "Ready-to-move 2 BHK with full occupancy certificate and open terrace.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Ready OC"
                    },
                    {
                            "id": "euphoria-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Ready",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 1022,
                            "superArea": 1365,
                            "balconyArea": 80,
                            "facing": "North-East Facing",
                            "price": "₹1.03 Cr - 1.10 Cr",
                            "priceLabel": "Starting from",
                            "description": "Spacious ready 3 BHK residence with 3 well-lit bedrooms.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "19'6\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Ready OC"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "937",
            "slug": "one-aretha-dhanori",
            "title": "One Aretha",
            "developer": "Aretha Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹85 Lac - 1.60 Cr",
            "numericPrice": 8500000,
            "bhk": [
                    "2 BHK",
                    "3 BHK",
                    "4 BHK"
            ],
            "area": "784 - 1,246 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2027",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "Boutique Living",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "One Aretha is a premier 4-acre development in Dhanori offering 2 BHK (784 sq.ft.), 3 BHK (1082 sq.ft.), and 4 BHK (1246 sq.ft.) homes with curated sky amenities and close proximity to IT corridors.",
            "amenities": [
                    "Signature Infinity Pool",
                    "Sky Lounge",
                    "Gym",
                    "Landscaped Gardens",
                    "Banquet Hall",
                    "24/7 Security",
                    "EV Points"
            ],
            "floorPlans": [
                    {
                            "id": "aretha-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Aretha",
                            "config": "2 BHK Premium Suite",
                            "carpetArea": 784,
                            "superArea": 1045,
                            "balconyArea": 60,
                            "facing": "East Facing",
                            "price": "₹85 Lac",
                            "priceLabel": "Starting from",
                            "description": "Elegantly finished 2 BHK residence with deck overlooking greenery.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "16'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "12'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'0\" × 10'0\""
                                    }
                            ],
                            "tag": "Value"
                    },
                    {
                            "id": "aretha-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Aretha",
                            "config": "3 BHK Luxury Flat",
                            "carpetArea": 1082,
                            "superArea": 1445,
                            "balconyArea": 80,
                            "facing": "North Facing",
                            "price": "₹1.22 Cr",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK home with 3 bathrooms and wide entertaining balcony.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "20'0\" × 12'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'6\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Popular"
                    },
                    {
                            "id": "aretha-4bhk",
                            "bhk": "4 BHK",
                            "bhkCategory": "4 BHK",
                            "name": "4 BHK Aretha",
                            "config": "4 BHK Grand Flat",
                            "carpetArea": 1246,
                            "superArea": 1660,
                            "balconyArea": 100,
                            "facing": "East Facing",
                            "price": "₹1.60 Cr",
                            "priceLabel": "Starting from",
                            "description": "Expansive 4 BHK family residence with panoramic view deck.",
                            "rooms": [
                                    {
                                            "name": "Grand Living",
                                            "size": "22'0\" × 13'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "15'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "13'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 4",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Ultra Luxury"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "938",
            "slug": "prestigia-unique-properties-dhanori",
            "title": "PRESTIGIA",
            "developer": "Unique Properties",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹89 Lac - 3.13 Cr",
            "numericPrice": 8900000,
            "bhk": [
                    "2 BHK",
                    "3 BHK",
                    "4 BHK"
            ],
            "area": "883 - 3,115 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2028",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": true,
            "verified": true,
            "badge": "Ultra Luxury Duplex",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "PRESTIGIA by Unique Properties is an elite low-density development of B+G+7 floors across 1.5 acres in Dhanori. Features lavish 2 BHK, 3 BHK, 3 BHK Duplex & Penthouse, and 4 BHK Duplex & Penthouse.",
            "amenities": [
                    "Private Elevator Access",
                    "Rooftop Swimming Pool",
                    "Clubhouse",
                    "Gym",
                    "Landscaped Courtyards",
                    "24/7 Security",
                    "EV Stations"
            ],
            "floorPlans": [
                    {
                            "id": "prestigia-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Prestigia",
                            "config": "2 BHK Luxury Suite",
                            "carpetArea": 883,
                            "superArea": 1180,
                            "balconyArea": 70,
                            "facing": "East Facing",
                            "price": "₹89 Lac - 1.06 Cr",
                            "priceLabel": "Starting from",
                            "description": "Generous 2 BHK with options from 883 to 1,060 sq.ft.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "17'6\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    }
                            ],
                            "tag": "Spacious"
                    },
                    {
                            "id": "prestigia-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Prestigia",
                            "config": "3 BHK Family Suite",
                            "carpetArea": 1183,
                            "superArea": 1575,
                            "balconyArea": 90,
                            "facing": "North-East Facing",
                            "price": "₹1.19 Cr",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK home (1183 - 1188 sq.ft.) with premium Italian marble flooring.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "21'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "15'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "13'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "12'0\" × 11'0\""
                                    }
                            ],
                            "tag": "Flagship"
                    },
                    {
                            "id": "prestigia-3bhk-duplex",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Luxury Duplex",
                            "config": "3 BHK Duplex Suite",
                            "carpetArea": 1563,
                            "superArea": 2080,
                            "balconyArea": 150,
                            "facing": "East Facing",
                            "price": "₹1.57 Cr - 1.87 Cr",
                            "priceLabel": "Starting from",
                            "description": "Double-height living duplex with internal designer staircase and dual balconies (1563 - 1861 sq.ft.).",
                            "rooms": [
                                    {
                                            "name": "Double-Height Living",
                                            "size": "24'0\" × 15'0\""
                                    },
                                    {
                                            "name": "Master Sanctuary",
                                            "size": "16'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "13'0\" × 11'6\""
                                    }
                            ],
                            "tag": "Duplex"
                    },
                    {
                            "id": "prestigia-3bhk-penthouse",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Sky Penthouse",
                            "config": "3 BHK Penthouse Suite",
                            "carpetArea": 2647,
                            "superArea": 3520,
                            "balconyArea": 380,
                            "facing": "North Facing",
                            "price": "₹2.66 Cr - 2.70 Cr",
                            "priceLabel": "Starting from",
                            "description": "Palatial 3 BHK penthouse (2647 - 2690 sq.ft.) with expansive private rooftop sun deck.",
                            "rooms": [
                                    {
                                            "name": "Grand Entertainer Hall",
                                            "size": "28'0\" × 18'0\""
                                    },
                                    {
                                            "name": "Master Sanctuary",
                                            "size": "18'0\" × 14'0\""
                                    },
                                    {
                                            "name": "Sky Terrace",
                                            "size": "30'0\" × 14'0\""
                                    }
                            ],
                            "tag": "Ultra Luxury Penthouse"
                    },
                    {
                            "id": "prestigia-4bhk-duplex",
                            "bhk": "4 BHK",
                            "bhkCategory": "4 BHK",
                            "name": "4 BHK Luxury Duplex",
                            "config": "4 BHK Duplex Suite",
                            "carpetArea": 1896,
                            "superArea": 2520,
                            "balconyArea": 180,
                            "facing": "East Facing",
                            "price": "₹1.90 Cr - 2.11 Cr",
                            "priceLabel": "Starting from",
                            "description": "Grand 4 BHK duplex (1896 - 2105 sq.ft.) with 4 master suites and private family lounge.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "26'0\" × 16'0\""
                                    },
                                    {
                                            "name": "Master Bedroom",
                                            "size": "18'0\" × 14'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "15'0\" × 12'6\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 4",
                                            "size": "13'0\" × 11'6\""
                                    }
                            ],
                            "tag": "Ultra Luxury Duplex"
                    },
                    {
                            "id": "prestigia-4bhk-penthouse",
                            "bhk": "4 BHK",
                            "bhkCategory": "4 BHK",
                            "name": "4 BHK Presidential Penthouse",
                            "config": "4 BHK Penthouse",
                            "carpetArea": 2801,
                            "superArea": 3730,
                            "balconyArea": 420,
                            "facing": "North Facing",
                            "price": "₹2.81 Cr - 3.13 Cr",
                            "priceLabel": "Starting from",
                            "description": "The pinnacle of Dhanori luxury: 4 BHK Penthouse (2801 - 3115 sq.ft.) with 360-degree terrace panorama.",
                            "rooms": [
                                    {
                                            "name": "Palatial Living",
                                            "size": "32'0\" × 20'0\""
                                    },
                                    {
                                            "name": "Presidential Suite",
                                            "size": "20'0\" × 16'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "16'0\" × 14'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "15'0\" × 13'0\""
                                    },
                                    {
                                            "name": "Bedroom 4",
                                            "size": "14'0\" × 12'6\""
                                    }
                            ],
                            "tag": "Crown Penthouse"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "939",
            "slug": "i-life-4-dhanori",
            "title": "I LIFE 4",
            "developer": "ILIFE Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹95 Lac - 1.15 Cr",
            "numericPrice": 9500000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "839 - 1,028 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2029",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Smart Home",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "I LIFE 4 in Dhanori features 2 modern towers of G+11 floors on a 1-acre parcel. Offering 2 BHK (839 sq.ft.) and 3 BHK (984-1028 sq.ft.) smart residences with advanced home automation and energy-efficient architecture.",
            "amenities": [
                    "Home Automation",
                    "Swimming Pool",
                    "Gymnasium",
                    "Kids Play Area",
                    "CCTV Security",
                    "Covered Parking",
                    "Clubhouse"
            ],
            "floorPlans": [
                    {
                            "id": "ilife-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Smart",
                            "config": "2 BHK Automation Suite",
                            "carpetArea": 839,
                            "superArea": 1120,
                            "balconyArea": 65,
                            "facing": "East Facing",
                            "price": "₹95 Lac",
                            "priceLabel": "Starting from",
                            "description": "Spacious automated 2 BHK with touch-panel controls and large balcony.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "17'0\" × 11'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "11'6\" × 10'6\""
                                    }
                            ],
                            "tag": "Smart Home"
                    },
                    {
                            "id": "ilife-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Smart",
                            "config": "3 BHK Automation Suite",
                            "carpetArea": 984,
                            "superArea": 1310,
                            "balconyArea": 80,
                            "facing": "North Facing",
                            "price": "₹1.05 Cr - 1.15 Cr",
                            "priceLabel": "Starting from",
                            "description": "Generous 3 BHK home (984 - 1028 sq.ft.) with integrated IoT smart systems.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "19'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Future Ready"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "940",
            "slug": "belmont-skydale-dhanori",
            "title": "Belmont SkyDale",
            "developer": "Belmont Developers",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹95 Lac - 1.05 Cr",
            "numericPrice": 9500000,
            "bhk": [
                    "3 BHK"
            ],
            "area": "1,012 - 1,084 sq.ft.",
            "status": "Under Construction",
            "possession": "Dec 2028",
            "isNewLaunch": false,
            "isFeatured": false,
            "isTrending": false,
            "verified": true,
            "badge": "Low Density",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Belmont SkyDale is a low-density boutique 7-storey building on a 1-acre plot in Dhanori. Exclusively offering 3 BHK residences (1012-1084 sq.ft.) for discerning families seeking privacy.",
            "amenities": [
                    "Rooftop Garden",
                    "Gym",
                    "Kids Play Area",
                    "Solar Lighting",
                    "24/7 Security",
                    "Covered Parking"
            ],
            "floorPlans": [
                    {
                            "id": "belmont-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK SkyDale",
                            "config": "3 BHK Boutique Residence",
                            "carpetArea": 1012,
                            "superArea": 1350,
                            "balconyArea": 75,
                            "facing": "East Facing",
                            "price": "₹95 Lac - 1.05 Cr",
                            "priceLabel": "Starting from",
                            "description": "Spacious 3 BHK residence with only 4 homes per floor for maximum privacy.",
                            "rooms": [
                                    {
                                            "name": "Living & Dining",
                                            "size": "19'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "14'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "11'0\" × 10'6\""
                                    }
                            ],
                            "tag": "Exclusive"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    },
    {
            "id": "941",
            "slug": "aaiji-crystal-dhanori",
            "title": "Aaiji Crystal",
            "developer": "Aaiji Group",
            "location": "Dhanori, Pune",
            "locality": "Dhanori",
            "city": "Pune",
            "propertyCategory": "residential",
            "propertyType": "Apartment",
            "purpose": "buy",
            "price": "₹1.15 Cr - 1.80 Cr",
            "numericPrice": 11500000,
            "bhk": [
                    "2 BHK",
                    "3 BHK"
            ],
            "area": "879 - 1,261 sq.ft.",
            "status": "Ready to Move",
            "possession": "Ready to Move",
            "isNewLaunch": false,
            "isFeatured": true,
            "isTrending": false,
            "verified": true,
            "badge": "Ready Possession",
            "image": "",
            "images": [],
            "videoUrl": "",
            "description": "Aaiji Crystal in Dhanori is a premium ready-possession development spread over 4 acres across 3 towers of 9 floors. Offers spacious 2 BHK (879-883 sq.ft.) and grand 3 BHK (1226-1261 sq.ft.) homes with OC received.",
            "amenities": [
                    "Grand Clubhouse",
                    "Swimming Pool",
                    "Gym",
                    "Landscaped Garden",
                    "Kids Play Area",
                    "24/7 Security",
                    "Intercom",
                    "Power Backup"
            ],
            "floorPlans": [
                    {
                            "id": "aaiji-2bhk",
                            "bhk": "2 BHK",
                            "bhkCategory": "2 BHK",
                            "name": "2 BHK Crystal",
                            "config": "2 BHK Luxury Suite",
                            "carpetArea": 879,
                            "superArea": 1170,
                            "balconyArea": 65,
                            "facing": "East Facing",
                            "price": "₹1.15 Cr",
                            "priceLabel": "Starting from",
                            "description": "Ready-to-move 2 BHK luxury residence with immediate possession and OC.",
                            "rooms": [
                                    {
                                            "name": "Living Room",
                                            "size": "17'6\" × 12'0\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "13'6\" × 11'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "12'0\" × 11'0\""
                                    }
                            ],
                            "tag": "Ready OC"
                    },
                    {
                            "id": "aaiji-3bhk",
                            "bhk": "3 BHK",
                            "bhkCategory": "3 BHK",
                            "name": "3 BHK Crystal Grande",
                            "config": "3 BHK Grand Home",
                            "carpetArea": 1226,
                            "superArea": 1635,
                            "balconyArea": 95,
                            "facing": "North-East Facing",
                            "price": "₹1.75 Cr - 1.80 Cr",
                            "priceLabel": "Starting from",
                            "description": "Lavish 3 BHK ready home with over 1,226 sq.ft. carpet area and expansive open sit-outs.",
                            "rooms": [
                                    {
                                            "name": "Grand Living",
                                            "size": "22'0\" × 13'6\""
                                    },
                                    {
                                            "name": "Master Suite",
                                            "size": "15'6\" × 12'6\""
                                    },
                                    {
                                            "name": "Bedroom 2",
                                            "size": "13'0\" × 12'0\""
                                    },
                                    {
                                            "name": "Bedroom 3",
                                            "size": "12'0\" × 11'0\""
                                    }
                            ],
                            "tag": "Ultra Luxury Ready"
                    }
            ],
            "createdAt": "2026-11-28T07:54:42.777Z"
    }
];

function formatRow(row) {
    if (!row) return null;
    const parsedBhk = typeof row.bhk === "string" ? JSON.parse(row.bhk || "[]") : row.bhk || [];
    const numericPrice = Number(row.numeric_price || row.numericPrice || 0);
    const bedrooms = Array.isArray(parsedBhk) ? Number(parsedBhk[0]) || 0 : Number(parsedBhk) || 0;
    return {
        id: String(row.id),
        slug: row.slug,
        title: row.title,
        developer: row.developer,
        projectName: row.developer,
        location: row.location,
        locality: row.locality,
        city: row.city,
        propertyCategory: row.property_category || row.propertyCategory,
        propertyType: row.property_type || row.propertyType,
        purpose: row.purpose,
        price: numericPrice > 0 ? numericPrice : row.price,
        priceLabel: row.price,
        numericPrice,
        bhk: Array.isArray(parsedBhk) && parsedBhk.length === 1 ? parsedBhk[0] : parsedBhk,
        bedrooms,
        area: row.area,
        status: row.status,
        possession: row.possession,
        isNewLaunch: Boolean(row.is_new_launch || row.isNewLaunch),
        isFeatured: Boolean(row.is_featured || row.isFeatured),
        featured: Boolean(row.is_featured || row.isFeatured),
        isTrending: Boolean(row.is_trending || row.isTrending),
        verified: Boolean(row.verified),
        badge: row.badge,
        image: row.image,
        images: (() => {
            try {
                if (typeof row.images === "string") {
                    return row.images.startsWith("[") ? JSON.parse(row.images) : row.images.split(",").map((s) => s.trim()).filter(Boolean);
                }
                return Array.isArray(row.images) ? row.images : (row.image ? [row.image] : []);
            } catch {
                return row.image ? [row.image] : [];
            }
        })(),
        videoUrl: row.video_url || row.videoUrl,
        description: row.description,
        amenities: typeof row.amenities === "string" ? JSON.parse(row.amenities || "[]") : row.amenities || [],
        createdAt: row.created_at || row.createdAt
    };
}

export const PropertyModel = {
    async findAll() {
        return cache.getOrSet("properties:all", 15_000, async () => {
            if (isDBConnected()) {
                try {
                    const rows = await query("SELECT * FROM properties ORDER BY created_at DESC");
                    if (Array.isArray(rows) && rows.length > 0) return rows.map(formatRow);
                } catch (err) {
                    console.error("PropertyModel.findAll DB error:", err.message);
                }
            }
            return [...memoryProperties];
        });
    },

    async findBySlugOrId(identifier) {
        if (isDBConnected()) {
            try {
                const rows = await query(
                    "SELECT * FROM properties WHERE slug = ? OR id = ? LIMIT 1",
                    [identifier, identifier]
                );
                if (rows && rows.length > 0) return formatRow(rows[0]);
            } catch (err) {
                console.error("PropertyModel.findBySlugOrId DB error:", err.message);
            }
        }
        return memoryProperties.find(p => p.slug === identifier || String(p.id) === String(identifier)) || null;
    },

    async create(propertyData) {
        const id = String(Date.now());
        const now = new Date().toISOString();

        if (isDBConnected()) {
            await query(
                `INSERT INTO properties (
                    id, slug, title, developer, location, locality, city,
                    property_category, property_type, purpose, price, numeric_price,
                    bhk, area, status, possession, is_new_launch, is_featured, is_trending,
                    verified, badge, image, images, video_url, description, amenities
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    id,
                    propertyData.slug || id,
                    propertyData.title,
                    propertyData.developer || "",
                    propertyData.location || "",
                    propertyData.locality || "",
                    propertyData.city || "Pune",
                    propertyData.propertyCategory || "residential",
                    propertyData.propertyType || "Apartment",
                    propertyData.purpose || "buy",
                    propertyData.price || "",
                    propertyData.numericPrice || 0,
                    JSON.stringify(propertyData.bhk || []),
                    propertyData.area || "",
                    propertyData.status || "Under Construction",
                    propertyData.possession || "",
                    propertyData.isNewLaunch ? 1 : 0,
                    propertyData.isFeatured ? 1 : 0,
                    propertyData.isTrending ? 1 : 0,
                    propertyData.verified ? 1 : 0,
                    propertyData.badge || "",
                    propertyData.image || "",
                    JSON.stringify(propertyData.images || []),
                    propertyData.videoUrl || "",
                    propertyData.description || "",
                    JSON.stringify(propertyData.amenities || [])
                ]
            );
            return this.findBySlugOrId(id);
        }

        const newProperty = {
            id,
            createdAt: now,
            ...propertyData
        };
        memoryProperties.unshift(newProperty);
        return newProperty;
    },

    async update(id, updateData) {
        if (isDBConnected()) {
            const existing = await this.findBySlugOrId(id);
            if (!existing) return null;

            const merged = { ...existing, ...updateData };
            await query(
                `UPDATE properties SET
                    title = ?, developer = ?, location = ?, locality = ?, city = ?,
                    property_category = ?, property_type = ?, purpose = ?, price = ?, numeric_price = ?,
                    bhk = ?, area = ?, status = ?, possession = ?, is_new_launch = ?, is_featured = ?, is_trending = ?,
                    verified = ?, badge = ?, image = ?, images = ?, video_url = ?, description = ?, amenities = ?
                WHERE id = ?`,
                [
                    merged.title,
                    merged.developer || "",
                    merged.location || "",
                    merged.locality || "",
                    merged.city || "Pune",
                    merged.propertyCategory || "residential",
                    merged.propertyType || "Apartment",
                    merged.purpose || "buy",
                    merged.price || "",
                    merged.numericPrice || 0,
                    JSON.stringify(merged.bhk || []),
                    merged.area || "",
                    merged.status || "Under Construction",
                    merged.possession || "",
                    merged.isNewLaunch ? 1 : 0,
                    merged.isFeatured ? 1 : 0,
                    merged.isTrending ? 1 : 0,
                    merged.verified ? 1 : 0,
                    merged.badge || "",
                    merged.image || "",
                    JSON.stringify(merged.images || []),
                    merged.videoUrl || "",
                    merged.description || "",
                    JSON.stringify(merged.amenities || []),
                    id
                ]
            );
            return this.findBySlugOrId(id);
        }

        const index = memoryProperties.findIndex(p => p.id === id);
        if (index === -1) return null;
        memoryProperties[index] = { ...memoryProperties[index], ...updateData, updatedAt: new Date().toISOString() };
        return memoryProperties[index];
    },

    async delete(id) {
        if (isDBConnected()) {
            const result = await query("DELETE FROM properties WHERE id = ?", [id]);
            return result && result.affectedRows > 0;
        }

        const index = memoryProperties.findIndex(p => p.id === id);
        if (index === -1) return false;
        memoryProperties.splice(index, 1);
        return true;
    }
};
