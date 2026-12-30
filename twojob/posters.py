"""직무 사전과 같은 카드에 쓰는 짧은 표제. 본문과 검색 결과에는 한국어 원제를 쓴다."""
from html import escape
from pathlib import Path

from .covers import COLORS

MASK = (Path(__file__).resolve().parents[1] / "assets" / "card-mask.svg").read_text(encoding="utf-8").strip()

LABELS = {
    "affiliate": "Affiliate Marketing", "app": "iOS App Development",
    "archive": "File Archiving", "art": "Pet Portraits", "barista": "Cafe Closing Shift",
    "blog": "Blog Ads", "bmart": "Grocery Picking", "boardclass": "Board Game Classes",
    "bottle": "Bottle Recycling", "brunch": "Reader Support", "bungeo": "Bungeoppang Stall",
    "caddie": "Golf Caddie", "cafe": "Self-Service Cafe", "cafeteria": "Cafeteria Service",
    "cardnews": "Social Media Design", "carwash": "Mobile Car Wash", "checkout": "Rental Cleaning",
    "cleaning": "House Cleaning", "clip": "Naver Clip", "closet": "Clothing Resale",
    "consign": "Dropshipping", "contest": "Design Contests", "coupon": "Gift Card Resale",
    "course": "Online Courses", "dance": "Dance Studio Rental", "delivery": "Food Delivery",
    "dish": "Dishwashing", "dress": "Bridal Assistant", "driver": "Designated Driver",
    "ebook": "E-Book Publishing", "elements": "Design Assets", "event": "Event Staff",
    "exam": "Exam Proctor", "excel": "Excel Formulas", "expert": "Online Consulting",
    "extra": "Film Extra", "flex": "Parcel Delivery", "focus": "Focus Groups",
    "futsal": "Futsal Host", "giftdesk": "Wedding Gift Desk", "goshi": "Residence Cleaning",
    "handler": "Car Relocation", "haul": "Vehicle Delivery", "home": "Film Location Rental",
    "ice": "Ice Cream Shop", "imports": "Overseas Shopping", "invite": "Wedding Invitations",
    "kakao": "KakaoTalk Emoticons", "korean": "Korean Tutoring", "label": "AI Evaluation",
    "laundry": "Laundromat", "live": "Live Streaming", "local": "Local Resale",
    "market": "Flea Market", "milk": "Milk Delivery", "mingle": "Speed Dating Host",
    "minigame": "Mini Game Ads", "monimo": "Monimo Rewards", "notes": "Study Materials",
    "notion": "Notion Templates", "office": "Excel Tutoring", "packing": "Order Packing",
    "paperbook": "Print Publishing", "parking": "Parking Rental", "pcclean": "PC Cafe Cleaning",
    "pet": "Pet Sitting", "petride": "Pet Taxi", "premium": "Paid Newsletter",
    "printshop": "Print Shop", "products": "Product Listings", "proofread": "Proofreading",
    "resale": "Sneaker Resale", "room": "Party Room Rental", "scooter": "Scooter Relocation",
    "scrub": "Crochet Scrubbers", "serial": "Web Fiction", "shirts": "T-Shirt Design",
    "shopper": "Mystery Shopping", "shorts": "Short-Form Editing", "slides": "Slide Design",
    "snap": "Wedding Photography", "sponsor": "Sponsored Posts", "stay": "Room Hosting",
    "stickers": "Digital Stickers", "stock": "Stock Photography", "store": "Convenience Store",
    "study": "Study Cafe", "sunday": "Sunday Retail Shift", "survey": "Online Surveys",
    "towncar": "Car Rental", "triplink": "Travel Affiliates", "tutor": "Private Tutoring",
    "typing": "Document Typing", "used": "Used Books", "vend": "Vending Machines",
    "video": "YouTube Ads", "voice": "Voice Recording", "warehouse": "Warehouse Shift",
    "wedding": "Banquet Service", "zepeto": "Avatar Fashion",
}


def poster(meta):
    accent, background = COLORS[meta["category"]]
    keyword = LABELS[meta["slug"]]
    return (f'<div class="art" style="--ga:{accent};--gb:{background}" aria-hidden="true">'
            f'{MASK}<span class="kw">{escape(keyword)}</span></div>')
