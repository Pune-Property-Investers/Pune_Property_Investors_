import { query, isDBConnected } from "../config/db.js";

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
];

function formatRow(row) {
    if (!row) return null;
    return {
        id: String(row.id),
        slug: row.slug,
        title: row.title,
        developer: row.developer,
        location: row.location,
        locality: row.locality,
        city: row.city,
        propertyCategory: row.property_category || row.propertyCategory,
        propertyType: row.property_type || row.propertyType,
        purpose: row.purpose,
        price: row.price,
        numericPrice: Number(row.numeric_price || row.numericPrice || 0),
        bhk: typeof row.bhk === "string" ? JSON.parse(row.bhk) : row.bhk || [],
        area: row.area,
        status: row.status,
        possession: row.possession,
        isNewLaunch: Boolean(row.is_new_launch || row.isNewLaunch),
        isFeatured: Boolean(row.is_featured || row.isFeatured),
        isTrending: Boolean(row.is_trending || row.isTrending),
        verified: Boolean(row.verified),
        badge: row.badge,
        image: row.image,
        images: typeof row.images === "string" ? JSON.parse(row.images) : row.images || [],
        videoUrl: row.video_url || row.videoUrl,
        description: row.description,
        amenities: typeof row.amenities === "string" ? JSON.parse(row.amenities) : row.amenities || [],
        createdAt: row.created_at || row.createdAt
    };
}

export const PropertyModel = {
    async findAll() {
        if (isDBConnected()) {
            const rows = await query("SELECT * FROM properties ORDER BY updated_at DESC, created_at DESC");
            if (rows && rows.length > 0) {
                return rows.map(formatRow);
            }
        }
        return [...memoryProperties];
    },

    async findBySlugOrId(identifier) {
        if (isDBConnected()) {
            const rows = await query(
                "SELECT * FROM properties WHERE slug = ? OR id = ? LIMIT 1",
                [identifier, identifier]
            );
            if (rows && rows.length > 0) {
                return formatRow(rows[0]);
            }
        }
        return memoryProperties.find(p => p.slug === identifier || p.id === identifier) || null;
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
