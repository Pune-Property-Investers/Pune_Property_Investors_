-- Migration 003: Ensure developer contact columns & sync all 34 Pune developers
-- Safe to run in Hostinger phpMyAdmin on u108798717_ppi_production
-- (If phone/email columns already exist, skip the two ALTER TABLE lines or run statements individually.)

ALTER TABLE `developers` ADD COLUMN `phone` VARCHAR(50) NULL;
ALTER TABLE `developers` ADD COLUMN `email` VARCHAR(191) NULL;

INSERT INTO `developers` (`name`, `slug`, `domain`, `logo_url`, `website`, `phone`, `email`, `experience_years`, `total_projects`, `description`, `is_active`, `display_order`)
VALUES
('Shapoorji Pallonji', 'shapoorji-pallonji', 'shapoorjirealestate.com', '/logos/shapoorji_pallonji.jpg', 'https://www.shapoorjirealestate.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 30, 12, 'Iconic legacy real estate developer delivering landmark residential townships across Pune.', 1, 1),
('Vilas Javdekar', 'vilas-javdekar', 'vilasjavdekar.com', '/logos/vilas_javdekar.jpg', 'https://www.vilasjavdekar.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 25, 18, 'Trusted Pune developer known for quality construction and thoughtful community living.', 1, 2),
('Pride Purple', 'pride-purple', 'pridepurpleproperties.com', '/logos/pride_purple.jpg', 'https://www.pridepurpleproperties.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 22, 15, 'Leading Pune builder behind Parkland, Park Connect, and Pride World City developments.', 1, 3),
('Kohinoor Group', 'kohinoor-group', 'kohinoorpune.com', '/logos/kohinoor_group.webp', 'https://www.kohinoorpune.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 38, 25, 'Renowned Pune developer delivering Sada Sukhi Raho homes across East and West Pune.', 1, 4),
('Kolte Patil', 'kolte-patil', 'koltepatil.com', '/logos/kolte_patil.jpg', 'https://www.koltepatil.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 32, 24, 'Flagship listed Pune developer behind Life Republic and premium urban residences.', 1, 5),
('Gera Developments', 'gera-developments', 'gera.in', '/logos/gera.jpg', 'https://www.gera.in', '+91 73981 74444', 'admin@punepropertyinvestors.com', 50, 20, 'Pioneers of ChildCentric Homes and 7-year warranty residential projects in Pune.', 1, 6),
('VTP Realty', 'vtp-realty', 'vtprealty.in', '/logos/VTP_realty.jpg', 'https://www.vtprealty.in', '+91 73981 74444', 'admin@punepropertyinvestors.com', 20, 22, 'Pune''s top-selling developer specializing in Maximum Livable Area (MLA) high-rises.', 1, 7),
('K Raheja Corp', 'k-raheja-corp', 'krahejacorp.com', '/logos/K_raheja_corp.jpg', 'https://www.krahejacorp.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 40, 14, 'Luxury residential and IT park developer crafting bespoke living spaces in Pune.', 1, 8),
('SS Group', 'ss-group', 'ssgroupindia.com', '/logos/SS_group.jpg', 'https://www.ssgroupindia.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 18, 10, 'Quality residential developer delivering modern gated communities.', 1, 9),
('Pristine Developers', 'pristine-developers', 'pristineproperties.com', '/logos/pristine.png', 'https://www.pristineproperties.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 24, 16, 'Eco-friendly luxury homes across Kharadi, Wakad, and Bavdhan.', 1, 10),
('Lodha', 'lodha-group', 'lodhagroup.com', '/logos/lodha.png', 'https://www.lodhagroup.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 40, 15, 'India''s premier luxury developer crafting iconic Pune developments.', 1, 11),
('Godrej Properties', 'godrej-properties', 'godrejproperties.com', '/logos/goorej.png', 'https://www.godrejproperties.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 34, 20, 'Trusted national developer delivering sustainable luxury townships in Pune.', 1, 12),
('Mahindra Lifespaces', 'mahindra-lifespaces', 'mahindralifespaces.com', '/logos/mahindra_lifespaces.jpg', 'https://www.mahindralifespaces.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 28, 12, 'Net-zero and green-certified residential communities across Pune.', 1, 13),
('BramhaCorp', 'bramhacorp', 'bramhacorp.in', '/logos/bhramha_corp.png', 'https://www.bramhacorp.in', '+91 73981 74444', 'admin@punepropertyinvestors.com', 40, 18, 'Premier Pune builder behind luxury residences, commercial hubs, and hospitality landmarks.', 1, 14),
('City Corp', 'city-corp', 'citycorp.in', '/logos/city_corp.png', 'https://www.citycorp.in', '+91 73981 74444', 'admin@punepropertyinvestors.com', 25, 10, 'Developers of Amanora Park Town and integrated urban townships in Pune.', 1, 15),
('Duville Estates', 'duville-estates', 'duville.com', '/logos/duville_estate.png', 'https://www.duville.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 20, 8, 'Boutique riverfront developer crafting Riverdale residences in Kharadi, Pune.', 1, 16),
('Empyrean Leela', 'empyrean-leela', 'empyreanleela.com', '/logos/empyrean_leela.jpg', 'https://www.empyreanleela.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 12, 5, 'Contemporary residential developer focused on modern family living in Pune.', 1, 17),
('Goel Ganga', 'goel-ganga', 'goelgangadevelopments.com', '/logos/goel_ganga.png', 'https://www.goelgangadevelopments.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 40, 30, 'Established Pune developer with decades of residential and commercial excellence.', 1, 18),
('Kamalraj Group', 'kamalraj-group', 'kamalrajgroup.com', '/logos/kamalraj.png', 'https://www.kamalrajgroup.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 22, 14, 'Value-driven residential developer with flagship projects across Charoli and PCMC.', 1, 19),
('Kumar Realty', 'kumar-realty', 'kumarworld.com', '/logos/kumar_reality.png', 'https://www.kumarworld.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 55, 35, 'One of Pune''s most respected real estate brands delivering homes since 1966.', 1, 20),
('Magarpatta', 'magarpatta', 'magarpattacity.com', '/logos/magarpatta.jpg', 'https://www.magarpattacity.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 25, 10, 'Creators of Magarpatta City and Nanded City integrated eco-townships in Pune.', 1, 21),
('Majestique', 'majestique', 'majestiquelandmarks.com', '/logos/Majestique.png', 'https://www.majestiquelandmarks.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 18, 16, 'Fast-growing Pune developer known for smartly planned residential towers.', 1, 22),
('Mantra', 'mantra', 'mantraproperties.in', '/logos/mantra.jpg', 'https://www.mantraproperties.in', '+91 73981 74444', 'admin@punepropertyinvestors.com', 16, 20, 'Innovative Pune developer delivering Mantra Magnus, Mirari, and flagship urban homes.', 1, 23),
('Nyati Group', 'nyati-group', 'nyatigroup.com', '/logos/nyati.jpg', 'https://www.nyatigroup.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 26, 22, 'Renowned Pune builder known for architectural precision and timely delivery.', 1, 24),
('Paranjape', 'paranjape', 'pscl.in', '/logos/paranjape.png', 'https://www.pscl.in', '+91 73981 74444', 'admin@punepropertyinvestors.com', 35, 30, 'Trusted Pune developer behind Blue Ridge, Athashri, and Forest Trails.', 1, 25),
('Ravima', 'ravima', 'ravimaventures.com', '/logos/ravima.jpg', 'https://www.ravimaventures.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 15, 9, 'Quality residential and commercial builder serving East Pune corridors.', 1, 26),
('River Nest', 'river-nest', 'rivernestcharoli.com', '/logos/river_nest.png', 'https://www.rivernestcharoli.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 10, 5, 'Riverfront residential township developer in Charoli, Pune.', 1, 27),
('Rohan Builders', 'rohan-builders', 'rohanbuilders.com', '/logos/rohan.jpg', 'https://www.rohanbuilders.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 30, 22, 'Design-first Pune developer known for PLUS Homes and zero-wastage layouts.', 1, 28),
('RR Lunkad', 'rr-lunkad', 'rrlunkad.com', '/logos/rr_lunkad.png', 'https://www.rrlunkad.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 20, 12, 'Trusted real estate group delivering residential and commercial spaces in Pune.', 1, 29),
('Sai Ananta', 'sai-ananta', 'saiprocon.com', '/logos/sai_ananta.png', 'https://www.saiprocon.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 12, 6, 'High-rise residential developer building landmark towers in Charoli, Pune.', 1, 30),
('Shaligram', 'shaligram', 'shaligramgroup.com', '/logos/shaligram.png', 'https://www.shaligramgroup.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 15, 8, 'Developers of expansive gated townships in North-East Pune.', 1, 31),
('Sukhwani', 'sukhwani', 'sukhwaniconstructions.com', '/logos/sukhwani.png', 'https://www.sukhwaniconstructions.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 35, 25, 'Leading PCMC and Pune developer delivering residential & commercial landmarks.', 1, 32),
('Topaz', 'topaz', 'topazpune.com', '/logos/topaz.jpg', 'https://www.topazpune.com', '+91 73981 74444', 'admin@punepropertyinvestors.com', 10, 5, 'Modern high-rise residential developer in Charoli, Pune.', 1, 33),
('Unique Spaces', 'unique-spaces', 'uniquespaces.in', '/logos/unique_space.jpg', 'https://www.uniquespaces.in', '+91 73981 74444', 'admin@punepropertyinvestors.com', 16, 10, 'Boutique residential developer crafting quality urban homes in Pune.', 1, 34)
ON DUPLICATE KEY UPDATE
    `name` = VALUES(`name`),
    `domain` = VALUES(`domain`),
    `logo_url` = VALUES(`logo_url`),
    `website` = VALUES(`website`),
    `phone` = VALUES(`phone`),
    `email` = VALUES(`email`),
    `experience_years` = VALUES(`experience_years`),
    `total_projects` = VALUES(`total_projects`),
    `description` = VALUES(`description`),
    `is_active` = VALUES(`is_active`),
    `display_order` = VALUES(`display_order`);

-- Ensure every developer record has the standard contact details
UPDATE `developers`
SET `phone` = '+91 73981 74444',
    `email` = 'admin@punepropertyinvestors.com',
    `is_active` = 1;
