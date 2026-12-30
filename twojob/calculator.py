"""Monthly after-fee income calculator embedded in each two-job story."""
from html import escape

# The amounts and time budgets come from each article's metadata.
OPTIONS = {
    "bmart": ("근무 횟수", (0, 1, 2, 3), "급여를 받는 근무 시간", "일당",
              "지원할 지점에서 제시한 일당과 쉬는 시간을 확인하세요. 근무 형태를 바꾸면 일당과 유급 시간, 출근 횟수가 함께 바뀌어요."),
    "expert": ("세전 정산액", (), "", "",
               "결제·이용 수수료를 제외하고 정산된 금액을 넣으세요. 상품 등록과 상담 준비, 예약 관리 시간도 더해 주세요."),
    "local": ("판매대금", (), "", "",
              "판매가 끝나 실제로 받은 물건값을 합쳐 넣으세요. 안 팔린 물건을 촬영하고 채팅한 시간도 더해 주세요."),
    "cafeteria": ("근무 횟수", (0, 1, 2, 4), "배식 준비부터 뒷정리까지", "일당",
                  "급식실에서 나오라고 한 날 중에 갈 수 있는 날만 세어 보세요. 근무 시간이 다르면 일당도 확인하세요."),
    "brunch": ("세전 응원 수입", (), "", "",
               "정산센터에서 결제 수수료 등을 뺀 뒤 세금을 떼기 전 작가 몫을 넣으세요. 버튼을 누르면 시간과 비용도 함께 바뀌어요."),
    "bungeo": ("매출", (), "", "",
               "주말 닷새는 그때 쓴 재료비와 자릿세 등을 직접 넣어 주세요. 매출만 고치면 비용과 시간은 그대로예요."),
    "checkout": ("청소 횟수", (0, 2, 4, 5), "청소·세탁·마무리 사진 촬영", "보수",
                 "한 번에 받는 돈과 직접 부담할 교통비·세탁비를 넣으세요. 숙소 주인이 돌려주는 돈은 비용에서 빼세요."),
    "live": ("세전 후원 수입", (), "", "",
             "치지직에서 내 몫으로 정산한 후원 수입을 넣으세요. 방송 준비와 정리 시간, 장비 구입비도 반영하세요."),
    "laundry": ("매출", (), "", "",
                "월을 누르면 그달 매출과 지출로 바뀌어요. 직접 매출을 고치면 지출은 그대로예요. 차비와 수리비가 들었다면 추가해 주세요."),
    "archive": ("근무일 수", (0, 1, 2, 3), "대기와 휴식을 포함한 현장 체류", "일당",
                "일당과 현장 체류 시간을 공고에서 확인하세요. 출퇴근과 일자리를 찾는 시간은 별도로 더해요."),
    "voice": ("녹음 횟수", (0, 8, 16, 24), "실제 대화 녹음", "녹음료",
              "한 번 녹음하고 받는 보수를 원화로 넣으세요. 한 달간 마이크나 송금에 쓴 금액도 비용에 포함하세요."),
    "bottle": ("적립 일수", (0, 4, 7, 8), "씻고 들러서 넣는 데 더 쓴 시간", "적립액·잔액",
               "하루에 인정된 페트병 수에 10을 곱해 넣으세요. 양이 들쭉날쭉하면 하루 평균을 넣고, 지난달까지 남은 포인트를 따로 입력하세요."),
    "sunday": ("근무 횟수", (0, 1, 4, 5), "휴게시간 포함 매장에 머문 시간", "일당",
               "일당에는 돈을 받는 시간만, 매장에 머문 시간에는 무급 휴식도 포함하세요."),
    "closet": ("판매 수량", (0, 1, 3, 6), "", "정산액",
               "팔린 가격이 다르면 현금으로 받을 정산액의 평균을 넣으세요. 옷을 선별하고 포장하는 데 쓴 시간은 한 달치로 더해요."),
    "minigame": ("광고 수입", (0, 342, 30000), "", "",
                 "토스에서 광고 운영비와 수수료를 뺀 뒤 내 몫이 된 금액을 넣으세요. 부가세와 이전 달 이월액은 제외해요."),
    "packing": ("근무일 수", (0, 1, 2, 4), "점심과 휴식 포함 현장 체류", "일당",
                "교통비와 직접 낸 점심값을 하루 지출에 넣으세요. 공고를 확인하고 지원하는 시간은 한 달치로 더해요."),
    "office": ("수업 횟수", (0, 1, 2, 4), "준비·왕복·수업", "수업료",
               "여러 사람이 함께 배우면 그날 받을 수업료 합계를 넣으세요. 견적을 보내는 데 쓴 금액은 한 달에 한 번 빼요."),
    "cafe": ("매출", (), "", "",
             "월세·관리비와 전기료, 카드 수수료, 수리비는 재료비 외 지출에 합쳐 넣으세요. 재료비는 매출에 따라 따로 계산해요."),
    "pcclean": ("근무일 수", (0, 11, 26, 27), "매장 청소", "일당",
                "교통비는 하루 왕복 금액을 넣어요. 청소용품을 매장에서 주면 용품비는 0원으로 바꾸세요."),
    "slides": ("주문 건수", (0, 1, 2, 3), "발표 자료 제작과 수정", "작업비",
               "한 건을 완성할 때까지 쓴 시간을 분으로 넣어요. 견적을 보내는 데 쓴 비용과 시간은 월 단위로 따로 넣으세요."),
    "paperbook": ("판매 권수", (0, 1, 8, 17), "", "인세",
                  "부크크에서 책을 등록할 때 표시된 권당 작가 몫을 넣으세요. 이번 달에 홍보비나 책 구입비 등 쓴 돈이 없다면 지출을 0원으로 바꾸세요."),
    "haul": ("근무일 수", (0, 1, 2, 4), "운전·차량 점검·대기·복귀", "운송료",
             "하루 운송료에서 중개 수수료와 통행료를 뺀 금액을 넣어요. 교통비와 건별 보험료는 하루 비용에, 매월 내는 보험료는 월 비용에 넣으세요."),
    "proofread": ("주문 건수", (0, 1, 4, 8), "원고 교정·교열", "정산액",
                  "공백을 포함한 1만 자를 한 건으로 계산해요. 1천 자를 직접 고치는 데 걸린 시간에 10을 곱해 원고 교정 시간에 넣어 보세요."),
    "boardclass": ("학생 수", (0, 12, 20, 32), "", "강사료",
                   "학생 한 명당 받는 4주 강사료를 넣으세요. 두 반을 모두 여는 조건이에요. 한 반만 열리면 한 달 시간과 지출도 조정하세요."),
    "dish": ("근무일 수", (0, 1, 4, 8), "휴게 포함 매장에 있는 시간", "급여",
             "시급에 돈을 받는 시간만 곱해 하루 급여를 넣으세요. 교통비와 왕복 시간은 출근할 때마다 계산해요."),
    "cardnews": ("주문 건수", (0, 1, 2, 3, 4), "디자인·원고 작성", "정산액",
                 "카드뉴스 다섯 장을 한 건으로 계산해요. 글까지 맡으면 원고 쓰는 시간과 추가로 받는 금액도 넣으세요."),
    "dance": ("대여 수입", (0, 2057465, 2314732), "", "",
              "예약 수수료와 환불액을 뺀 대여료를 넣으세요. 임대료와 공과금, 청소비 등은 월 지출에 포함하세요."),
    "giftdesk": ("접수 예식 수", (0, 1, 2, 4), "축의금 접수 준비부터 인계까지", "예식 보수",
                 "출근부터 인계까지 실제 시간을 넣으세요. 두 예식을 같은 장소에서 맡았다면 교통비와 이동 시간은 두 건에 나눠 넣어요."),
    "invite": ("주문 건수", (0, 1, 2, 3), "그림·편집·수정·인쇄 확인·포장", "정산액",
               "손님이 낸 금액에서 판매 수수료를 뺀 정산액을 쓰세요. 인쇄비와 택배비 등은 주문마다, 홍보 등은 한 달에 한 번 넣어요."),
    "kakao": ("세전 정산액", (0, 2139344, 3449627), "", "",
              "정산서의 원천세를 떼기 전 금액을 넣어요. 기획부터 수정·홍보까지 이번 달에 쓴 시간과 도구 비용도 입력하세요."),
    "dress": ("예식 수", (0, 1, 2, 3, 4), "드레스 준비부터 반납까지", "예식 보수",
              "교육 이후 유료로 맡은 예식만 세세요. 준비물에 쓴 돈과 교육에 든 교통비는 그달 추가 비용으로, 교육 시간은 월 조율 시간에 더하세요."),
    "mingle": ("진행 횟수", (0, 1, 4, 5, 8), "준비·진행·뒷정리", "하루 보수",
               "시급에 돈을 받는 시간을 곱한 하루 보수를 넣으세요. 귀가 방법이 섞이면 한 달 교통비를 일한 횟수로 나눈 평균을 쓰세요."),
    "consign": ("광고비 빼기 전 수익", (0, 484051, 966883), "", "",
                "월매출에서 수수료와 공급처에 낸 상품값·배송비를 먼저 빼세요. 따로 쓴 광고비와 반품 비용 등은 아래에 넣어요. 이미 뺀 지출은 다시 빼지 마세요."),
    "tutor": ("학생 수", (0, 1, 2, 3, 4), "한 달 수업 시간", "과외비",
              "모든 학생이 같은 조건으로 수업한다고 가정해요. 각 학생에게 이번 달에 받은 과외비와 그 학생을 가르치는 데 쓴 비용, 시간을 넣으세요."),
    "study": ("매출", (), "", "",
              "이용권과 사물함 등 한 달 매출을 합쳐요. 월세와 관리비, 청소비, 결제 수수료 등 이번 달에 쓴 돈도 넣으세요."),
    "towncar": ("대여 정산액", (), "", "",
                "추천 보너스를 뺀 일반대여 지급액을 넣어요. 정산서에서 이미 빠진 수수료는 또 빼지 마세요. 주유비와 세차비, 추가 보험료 등 따로 쓴 돈만 적어요."),
    "scooter": ("옮긴 대수", (0, 1, 5, 20, 50), "찾기·운반·주차 확인", "보수",
                "일회성 보너스를 빼고 한 대당 평균 보수를 넣으세요. 기름값과 주차비는 옮긴 대수로 나눠요. 보험료 등 이 일로 추가 지출한 돈도 반영하세요."),
    "scrub": ("판매량", (0, 2, 3, 5, 10), "뜨기·포장", "판매가",
              "판매 수수료를 뺀 한 개 가격과 한 개를 뜨고 포장하는 데 쓰는 비용을 넣으세요. 열 개를 미리 만든 예시에서도 재료비와 제작 시간은 똑같이 적용해요."),
    "contest": ("상금 적립액", (), "", "잔액",
                "이번 달에 수수료를 빼고 쌓인 금액을 넣으세요. 이전 잔액에는 지난달까지 남은 돈만 넣어요. 떨어진 작품에 쓴 시간과 유료 프로그램 등 추가 지출도 포함하세요."),
    "carwash": ("세차 대수", (0, 1, 8, 16, 39), "세차와 사진 보고", "세차비",
                "이번 달에 끝낸 대수와 수당까지 합쳐 한 대당 받은 평균 세차비를 넣어요. 새로 산 장비와 소모품에 쓴 돈도 반영하세요."),
    "sponsor": ("게시한 편수", (0, 1, 2, 3, 4), "작성·수정·게시", "원고료",
                "업체가 승인하고 이번 달에 게시한 글만 세세요. 원고료가 다르면 한 편당 평균을 넣어요. 취재에 쓴 돈이나 별도 교통비도 빼세요."),
    "premium": ("유료 결제 건수", (0, 1, 5, 10, 20), "결제 한 건당 추가 응대", "정산액",
                "이번 달에 새로 결제한 건과 정기 결제를 더하고 전액 환불된 건은 빼세요. 글 쓰고 고친 시간은 월 단위로, 따로 문의에 답했다면 결제 한 건당 평균 시간을 넣어요."),
    "futsal": ("진행 횟수", (0, 1, 4, 7, 8), "준비·경기 진행·보고", "진행비",
               "보고서를 내고 진행비를 받는 횟수만 세세요. 추가 수당이 있다면 한 번에 받는 평균 금액을 넣어요."),
    "resale": ("판매량", (0, 1, 2, 3, 4), "포장·발송", "정산액",
               "판매가에서 수수료와 그 부가세를 뺀 정산액을 넣어요. 판매가가 다르면 한 켤레당 평균 정산액을 쓰세요. 매입비와 배송비를 직접 바꾸면 남은 재고에 쓴 돈은 따로 계산하세요."),
    "notes": ("판매 수익", (), "", "",
              "해피캠퍼스에서 판매 수수료를 떼고 적립된 금액을 넣어요. 이전 잔액은 이미 출금한 금액과 수수료를 빼고 적으세요."),
    "store": ("근무 횟수", (0, 4, 8, 12, 13), "점포에서 일한 시간", "급여",
              "한 번 출근해서 받는 세전 급여와 교통비를 넣어요. 야간 가산 예시는 상시 근로자 5인 이상인 사업장에서 밤 10시부터 한 시간 일할 때예요. 휴게시간이나 주휴수당은 별도예요."),
    "home": ("촬영 팀 수", (0, 1, 2, 3, 4), "집을 빌려준 시간", "대여료",
             "촬영을 마친 팀만 세세요. 팀마다 촬영 시간이 다르면 한 팀당 평균 정산액과 평균 대여 시간을 넣어요. 예약이 없어도 문의나 답사에 쓴 시간은 남아요."),
    "app": ("광고 수입", (), "", "",
            "지급을 기다리는 잔액과 이번 달 수입을 각각 달러당 1,400원으로 환산해 넣어요. 이전에 지급받은 돈은 빼세요. 비용은 연회비의 한 달치와 서버 이용료 등 직접 부담한 금액을 더해요."),
    "imports": ("주문 수익", (), "", "",
                "판매액에서 해외 물건값, 배송비, 쇼핑몰 수수료와 반품 손실을 먼저 빼세요. 손해를 봤다면 주문 수익은 0원, 손실은 월 비용에 한 번만 더하세요. 문의와 반품 처리 시간도 넣어요."),
    "caddie": ("근무 일수", (0, 1, 2, 4, 5), "준비·대기와 경기", "하루 캐디피",
               "하루에 받은 캐디피가 같은 날을 세세요. 날씨 때문에 금액이 줄어든 날도 있으면 하루 평균액을 넣어요. 교통비는 하루 한 번 빼고, 왕복 시간도 하루 한 번만 세요."),
    "zepeto": ("확정 수익", (0, 227, 228, 519), "", "잔액·환율",
               "지급 대상이 된 젬만 입력하세요. 전에 쌓인 잔액과 새로 확정된 젬을 구분해요. 이미 찾은 젬은 잔액에서 빼고, 이번 달에 직접 쓴 비용은 원화로 적으세요."),
    "petride": ("운행 정산액", (), "", "",
                "앱에서 수수료 등을 뺀 정산액을 합쳐요. 손님을 만나러 가는 길과 귀가까지 든 충전비나 기름값, 돌려받지 못한 통행료, 청소비를 넣으세요. 처음 산 물품은 산 달에만 더해요."),
    "ice": ("매출", (), "", "",
            "손님이 결제한 금액을 매출에 넣고, 사들인 상품값과 월세, 전기료 등을 지출에 넣어요. 일한 시간에는 매장에 오가는 시간도 더하세요. 재고로 남은 물건값까지 이번 달에 다 뺀 계산이에요."),
    "course": ("판매 건수", (0, 1, 3, 5, 10), "건당 추가 응대", "강사 몫",
               "환불 없이 같은 정산액을 받는 판매만 세세요. 제작과 홍보, 질문 답변 시간을 한 달치 합쳐 넣어요. 건마다 걸리는 시간을 따로 넣으면 월 합계에서는 그만큼 빼세요."),
    "milk": ("배달 일수", (0, 1, 8, 9), "하루 배달 시간", "일급",
             "일급을 받는 구역을 기준으로 계산해요. 우유를 싣는 시간까지 넣고, 첫 동행이나 재배달에 따로 든 시간은 월 추가 시간에 더하세요."),
    "art": ("완료 건수", (0, 1, 2, 3, 4), "요청 확인·그림·수정·전달", "정산액·잔액",
            "그림을 보내고 주문이 완료돼 수익금이 생긴 건만 세세요. 이전에 쌓인 돈은 출금 기준에만 더해요. 개인 비용은 수익금에서 빠지지 않아요."),
    "stay": ("숙박 팀 수", (), "청소·세탁·안내", "팀당 정산액",
             "한 팀이 머무는 동안 받을 금액과 비용을 넣어요. 숙박 기간이 다르면 각 항목에 팀당 평균을 넣고, 빈방으로 두는 날도 일정에 포함해 보세요."),
    "handler": ("운행 건수", (0, 1, 2, 4, 8), "이동·운전·반납·귀가", "보상",
                "같은 보상을 받고 옮긴 차만 세세요. 집에 오는 차비 등 내가 낼 금액과 사진을 찍고 돌아오기까지 걸린 시간을 넣어요. 앱에서 일감을 찾은 시간도 한 달치 합쳐서 넣으세요."),
    "market": ("판매량", (0, 4, 5, 8, 12), "판매 후 추가 작업", "판매가",
               "한 개 값에서 결제 수수료를 뺀 돈을 넣어요. 판매대에서 손님을 기다린 시간까지 포함해 준비부터 철수까지 쓴 시간을 합치세요. 판매가 끝난 뒤 개별 작업이 더 없다면 개당 시간은 0분이에요."),
    "serial": ("유료 판매 건수", (0, 9, 10, 12, 13), "판매 후 추가 작업", "작가 몫",
               "한 편을 한 번 판매하면 한 건으로 세세요. 여러 경로로 팔았을 때는 수수료와 그 부가세를 뺀 건당 평균액을 원 단위로 넣어요. 집필·수정·홍보에 쓴 시간은 이번 달 합계로 넣으세요."),
    "shopper": ("조사 건수", (0, 1, 2, 3, 4), "준비·매장 방문·보고서", "조사비",
                "구매비를 돌려받는 돈은 조사비에서 빼세요. 건별 비용에는 교통비와 돌려받지 못하는 지출을 넣어요. 조사에 지원한 시간은 배정받지 못한 건까지 월 추가 시간에 더하세요."),
    "snap": ("촬영 건수", (0, 1, 2, 3, 4), "현장 촬영", "촬영비",
             "같은 조건으로 배정받은 예식만 세세요. 예식이 길어졌다면 촬영비는 그대로 두고 현장 시간만 늘려 보세요. 보정도 맡았다면 파일 전달 시간에 더해요."),
    "used": ("판매량", (0, 1, 3, 5, 10), "포장·발송", "정산액",
             "한 권씩 따로 팔 때 수수료와 내가 낸 배송비를 뺀 정산액을 넣어요. 그 책의 매입비와 포장비는 별도로 빼요. 팔리지 않은 책까지 구하고 등록하는 데 쓴 시간은 월 추가 시간에 넣으세요."),
    "label": ("작업 보수", (0, 367705, 600600), "", "",
              "추천 보너스를 빼고 작업으로 받은 금액만 원화로 환산해요. 환전·송금 비용을 이미 뺐다면 중복해서 넣지 마세요. 과제를 준비하고 지침을 익힌 시간도 포함해요."),
    "vend": ("원가를 뺀 돈", (0, 550000, 1646520, 1852335), "", "",
             "판매액에서 팔린 상품의 원가를 먼저 빼세요. 이번 달 비용에는 자리 사용료와 전기료, 이동비 등 아직 빼지 않은 돈만 넣어요. 매입과 재고 보충, 청소 시간도 더해요."),
    "video": ("영상 수입", (0, 50000, 100000, 200000), "", "",
              "유튜브 스튜디오의 콘텐츠 수익에서 ‘동영상’을 고른 뒤 그달 금액을 원화로 넣어요. 이미 내 몫이므로 55%를 또 곱하지 마세요. 기획, 촬영, 편집과 댓글에 쓴 시간을 합쳐요."),
    "extra": ("촬영 일수", (0, 1, 2, 3, 4), "현장 대기·촬영", "출연료",
              "같은 일급으로 일한 날만 세세요. 집합부터 실제 해산까지 걸린 시간을 넣고, 지원과 의상 준비에 쓴 시간은 월 추가 시간에 더하세요."),
    "room": ("정산액", (0, 800000, 900000, 1000000), "", "",
             "이용을 마친 팀의 대여료에서 환불과 수수료를 뺀 합계예요. 예시 버튼은 한 팀당 10만 원과 90분으로 계산해요. 직접 입력할 때는 청소·이동·연락 시간과 실제 지출도 바꿔 주세요."),
    "ebook": ("판매량", (0, 1, 2, 4, 5), "판매 후 응대", "작가 몫",
              "한 권당 작가 몫이 같은 판매만 세세요. 글을 쓰고 표지를 만들고 책을 알린 시간은 이번 달에 쓴 만큼만 넣어요. 출간할 때 한 번만 쓴 돈도 그달에만 빼세요."),
    "focus": ("참석 횟수", (0, 1, 2, 3), "좌담회 참여", "사례비",
              "같은 시간과 사례비로 참여한 조사만 세세요. 상품권은 빼고, 선정되지 않은 조사까지 포함해 신청과 사전 통화에 쓴 시간을 더하세요."),
    "flex": ("근무 일수", (0, 1, 2, 3, 4), "배송·분류", "배송비",
             "하루 배송비와 기름값 중 내 몫을 넣으세요. 물량과 단가가 같다고 본 예시예요. 이동과 대기도 포함해 보세요."),
    "stickers": ("판매 수익", (0, 1069, 14977, 30125), "", "잔액",
                 "판매 대금 중 작가 몫으로 확정된 금액만 넣어요. 제작비는 그달에 지출한 금액을 합치고, 미리 쓴 시간과 수정·등록 시간도 포함하세요."),
    "shorts": ("편수", (0, 4, 8, 12, 20), "편집·검수", "편집비",
               '편당 정산액이 같은 일만 넣어 주세요. 쇼핑 쇼츠 공고는 <a href="#al-mix">두 단가로 나눠 계산</a>할 수 있어요.'),
    "pet": ("방문 횟수", (0, 4, 8, 16, 24), "돌봄", "방문료",
            "한 번 다녀올 때마다 드는 교통비와 주차비를 더해 주세요. 첫 교육이나 사전 만남은 월 추가 시간에 넣어요."),
    "notion": ("판매량", (0, 1, 2, 5, 10), "구매 후 응대", "판매가·환율",
               "환불 없이 노션에서 직접 판매한 경우예요. 다음 달부터는 그달에 쓴 홍보와 수정 시간만 넣어요."),
    "stock": ("판매량", (0, 1, 5, 10, 13), "판매 후 응대", "로열티",
              "팔린 건마다 따로 일하지 않았다면 건당 시간은 0분으로 두세요. 촬영과 등록 시간은 월 추가 시간에 넣어요."),
    "excel": ("주문 건수", (0, 1, 4, 8, 16), "상담·작업·검수", "작업비",
              "수식 여러 개를 묶어 주문받았다면 묶음 전체를 한 건으로 보고 정산액과 작업 시간을 함께 바꿔 주세요."),
    "event": ("근무 일수", (0, 1, 2, 3, 4), "행사 근무", "일급",
              "하루 일급이 같은 날만 넣어요. 행사 준비와 철수도 근무시간에 포함하고, 공고를 찾고 지원한 시간은 월 추가 시간에 더하세요."),
    "warehouse": ("근무 일수", (0, 1, 2, 3, 4), "센터 근무", "일급",
                  "일급과 근무시간이 같은 날만 넣어요. 출퇴근과 셔틀 대기 시간은 왕복 시간에 넣고, 일급에 포함되지 않은 수당은 별도로 확인하세요."),
    "exam": ("근무 횟수", (0, 1, 2, 3, 4), "집합부터 종료·왕복", "일급",
             "일급이 같은 날끼리 세세요. 집합부터 끝나는 시각까지 점심시간을 포함하고, 왕복 교통비와 추가로 든 식비는 건별 비용에 넣어요."),
    "wedding": ("근무 횟수", (0, 1, 2, 4, 8), "현장·왕복", "일급",
                "일급이 같은 날끼리 세세요. 현장에 있던 시간에 왕복 시간을 더해요. 보건증 발급에 돈을 썼다면 그달에만 월 고정비에 넣어요."),
    "korean": ("정규 수업 횟수", (), "수업·준비·피드백", "수업료",
               "정산이 확정된 정규 수업만 세세요. 수수료율이 바뀌면 한 번에 받은 평균 금액을 원화로 넣어요. 체험 수업과 프로필 작성 시간은 월 추가 시간에 더해요."),
    "parking": ("유료 이용 건수", (0, 1, 4, 10, 20), "연락·이용 내역 확인", "주차비",
                "내가 현금으로 받는 건만 세세요. 이용 시간마다 요금이 다르면 한 건당 평균 정산액을 넣어요. 시간은 내가 직접 관리한 시간만 넣으세요."),
    "delivery": ("배달 건수", (0, 1, 4, 7, 8), "배달·이동", "배달료",
                 "배달료에서 이미 뺀 비용은 다시 빼지 마세요. 대기와 귀가에 따로 쓴 시간은 배달을 못 한 날까지 합쳐서 월 추가 시간에 넣어요."),
    "blog": ("광고 수입", (0, 173, 599, 3032), "", "잔액",
             "이번 달 비용과 글을 쓰거나 고친 시간을 합쳐 보세요. 지난달까지 쌓인 돈 중 이미 지급되거나 전환된 금액은 잔액에서 빼세요."),
    "elements": ("그림 수입", (0, 4845, 5248, 7009), "", "잔액",
                 "이번 달 제작과 관리에 쓴 돈과 시간을 합쳐 보세요. 지난달까지 쌓인 돈 중 아직 지급받지 않은 금액만 잔액에 넣어요."),
    "survey": ("적립액", (0, 1950, 6075, 7816), "", "잔액",
               "패널나우에서 1포인트를 1원으로 계산해요. 현금으로 바꾸기 전의 잔액과 이번 달에 새로 모은 금액을 구분해 주세요. 중간에 끝난 설문에 쓴 시간도 포함해요."),
    "affiliate": ("추천 수수료", (0, 474, 21170, 85340), "", "",
                  "구매 취소와 반품을 반영한 수수료를 입력하세요. 후기를 쓰려고 따로 산 물건값과 글을 쓴 시간도 넣어 보세요."),
    "driver": ("운행 정산액", (0, 1, 4, 8), "", "",
               "수수료와 보험료 등 이미 공제된 돈은 다시 빼지 마세요. 귀가 교통비와 다음 손님을 기다리거나 집에 오는 데 쓴 시간도 더해요."),
    "typing": ("주문 건수", (0, 1, 2, 4, 8), "본문·표 입력", "작업비",
               "페이지 수와 표 개수가 같아도 글자 수에 따라 시간이 달라져요. 한 주문 전체의 작업비에서 수수료를 뺀 뒤 입력하세요."),
    "shirts": ("판매량", (0, 1, 2, 3, 10), "판매 후 응대", "디자인 수익",
               "출고가 끝나 정산 대상인 수량만 넣어요. 샘플을 따로 사지 않은 달에는 샘플 비용을 월 고정비에서 빼세요."),
    "products": ("등록 건수", (0, 100, 120, 140, 200), "자료 확인·등록·수정", "등록비",
                 "같은 단가로 일을 마친 건만 세세요. 의류 예시를 보려면 건당 1,500원으로 바꾸고, 실제 사진 작업 시간까지 포함하세요."),
    "cleaning": ("방문 횟수", (0, 1, 3, 4, 8), "청소·이동·준비", "방문료",
                 "예약이 취소된 날은 빼고 끝낸 방문만 세세요. 첫 방문과 다음 방문의 정산액이 다르면 해당 월의 평균을 넣어요."),
}

DEFAULT_OPTIONS = ("완료 건수", (0, 1, 5, 10, 20), "작업 시간", "정산액",
                   "수수료를 뺀 금액을 넣어 주세요. 매번 드는 시간과 월 추가 시간을 나눠 적어요.")


def _settings(meta):
    slug, cfg = meta["slug"], meta["calc"]
    unit = escape(cfg["unit"])
    duration_label = OPTIONS.get(slug, DEFAULT_OPTIONS)[2]
    job_minutes = cfg["minutes"] - cfg.get("prep", 0) - cfg.get("extra", 0)

    def field(key, caption, suffix, low=0, high=100000000, step=1):
        mode = "numeric" if step == 1 else "decimal"
        value = job_minutes if key == "job" else (cfg.get("prior", 0) if key == "prior" else cfg[key])
        return (f'<label>{caption} <small>{suffix}</small>'
                f'<input type="number" name="{key}" id="m-{key}" data-title="{caption}" '
                f'inputmode="{mode}" step="{step}" min="{low}" max="{high}" '
                f'value="{value}" required autocomplete="off"></label>')

    if slug == "zepeto":
        return (field("prior", "지난달까지 남은 지급 대상 잔액", "젬")
                + field("rate", "달러 환율", "원/달러", 1, 100000, .01)
                + field("fixed", "제작·환전 등 이번 달 지출", "원")
                + field("base", "디자인·등록 등 일한 시간", "시간", 0, 744, .01))
    if slug == "minigame":
        return (field("fixed", "개발 도구·홍보 등 지출", "원/월")
                + field("base", "제작·수정·홍보 시간", "시간/월", 0, 744, .01))
    if slug == "closet":
        return (field("pay", "한 벌당 현금 정산액", "원/벌")
                + field("fixed", "옷 회수 등 한 달 지출", "원/월")
                + field("base", "옷 고르기·포장·가격 확인", "시간/월", 0, 744, .01))
    if slug == "cafe":
        return (field("materials", "매출에서 재료비가 차지하는 비율", "%", 0, 99)
                + field("fixed", "월세 등 재료비 외 지출", "원/월")
                + field("base", "방문·이동·주문·장부 정리", "시간/월", 0, 744, .01))
    if slug == "paperbook":
        return (field("pay", "한 권당 인세", "원/권", 1)
                + field("fixed", "홍보비와 직접 산 책값 등", "원/월")
                + field("base", "책을 만들고 알린 시간", "시간/월", 0, 744, .01))
    if slug == "boardclass":
        return (field("pay", "학생 한 명당 4주 강사료", "원/명", 1)
                + field("fixed", "교통비와 게임 구입비 등", "원/월")
                + field("base", "수업·준비·이동·연락", "시간/월", 0, 744, .01))
    if slug == "dance":
        return (field("fixed", "월세·관리비 등 한 달 지출", "원")
                + field("base", "예약·문의·청소·이동 시간", "시간", 0, 744, .01))
    if slug == "kakao":
        return (field("fixed", "그림 앱 등 한 달 비용", "원")
                + field("base", "기획·그림·수정·홍보 시간", "시간", 0, 744, .01))
    if slug == "consign":
        return (field("fixed", "광고비 등 이번 달 추가 지출", "원")
                + field("base", "상품 등록·주문 처리·문의 응대", "시간", 0, 744, .01))
    if slug == "expert":
        return (field("fixed", "상담에 따로 쓴 비용", "원")
                + field("base", "상담·준비·예약 관리", "시간", 0, 744, .01))
    if slug == "local":
        return (field("fixed", "교통비 등 거래 비용", "원")
                + field("base", "촬영·글쓰기·채팅·거래", "시간", 0, 744, .01))
    if slug == "brunch":
        return (field("fixed", "글쓰기에 쓴 비용", "원")
                + field("base", "글쓰기·수정·답글 시간", "시간", 0, 744, .01))
    if slug == "bungeo":
        return (field("fixed", "재료비·자릿세 등 총지출", "원")
                + field("base", "준비·판매·청소 시간", "시간", 0, 744, .01))
    if slug == "live":
        return (field("fixed", "장비 등 이번 달 지출", "원")
                + field("base", "방송·준비·정리 시간", "시간", 0, 744, .01))
    if slug in {"study", "laundry"}:
        return (field("fixed", "월세·청소비 등 월 지출", "원")
                + field("base", "방문·이동·문의 응대 시간", "시간", 0, 744, .01))
    if slug == "towncar":
        return (field("fixed", "보험·주유·세차 등 추가 비용", "원")
                + field("base", "예약·점검·세차 등 관리 시간", "시간", 0, 744, .01))
    if slug == "ice":
        return (field("fixed", "상품값·월세 등 총지출", "원")
                + field("base", "방문·주문·문의 등 일한 시간", "시간", 0, 744, .01))
    if slug == "room":
        return (field("fixed", "월세·공과금 등 이번 달 지출", "원")
                + field("base", "청소·이동·응대 등 일한 시간", "시간", 0, 744, .01))
    if cfg["unit"] == "원":
        inputs = [field("fixed", "이번 달에 쓴 비용", "원"),
                  field("base", "이번 달에 쓴 시간", "시간", 0, 744, .01)]
        if "threshold" in cfg:
            inputs.append(field("prior", "지난달까지 남은 잔액", "원"))
        if slug == "blog":
            inputs.append(field("threshold", "설정한 최소 지급액", "원", 50000, 10000000))
        return "".join(inputs)
    inputs = []
    if slug in {"cafeteria", "bmart"}:
        inputs.append(field("pay", "하루 일당", "원/회"))
    elif slug == "checkout":
        inputs.append(field("pay", "숙소 한 곳 청소비", "원/회"))
    elif slug == "bottle":
        inputs.append(field("pay", "하루 적립액", "원/일"))
        inputs.append(field("prior", "지난달까지 남은 포인트", "P"))
    elif slug == "voice":
        inputs.append(field("pay", "대화 한 번당 녹음료", "원/회"))
    elif slug == "archive":
        inputs.append(field("pay", "하루 일당", "원/일"))
    elif slug == "sunday":
        inputs.append(field("pay", "하루 일당", "원/회"))
    elif slug == "packing":
        inputs.append(field("pay", "하루 일당", "원/일"))
    elif slug == "office":
        inputs.append(field("pay", "한 번에 받는 수업료", "원/회"))
    elif slug == "pcclean":
        inputs.append(field("pay", "하루 일당", "원/일"))
    elif slug == "slides":
        inputs.append(field("pay", "발표 자료 한 건 작업비", "원/건"))
    elif slug == "haul":
        inputs.append(field("pay", "수수료·통행료를 뺀 운송료", "원/일"))
    elif slug == "proofread":
        inputs.append(field("pay", "1만 자 정산액 · 수수료 제외", "원/건"))
    elif slug == "dish":
        inputs.append(field("pay", "하루 세전 급여", "원/일"))
    elif slug == "cardnews":
        inputs.append(field("pay", "다섯 장 정산액 · 수수료 제외", "원/건"))
    elif slug in {"giftdesk", "invite"}:
        inputs.append(field("pay", "예식 한 건 보수 · 세전" if slug == "giftdesk" else "수수료를 뺀 주문 한 건 정산액", "원/건"))
    elif slug in {"dress", "mingle"}:
        inputs.append(field("pay", "예식 한 건 보수 · 세전" if slug == "dress" else "한 번 일한 보수 · 세전", "원/" + unit))
    elif slug == "tutor":
        inputs.append(field("pay", "학생 한 명의 월 과외비", "원/명"))
    elif slug == "scooter":
        inputs.append(field("pay", "한 대당 보수 · 세전", "원/대"))
    elif slug == "scrub":
        inputs.append(field("pay", "한 개 판매가 · 수수료 제외", "원/개"))
    elif slug == "carwash":
        inputs.append(field("pay", "수당 포함 세차비 · 세전", "원/대"))
    elif slug == "sponsor":
        inputs.append(field("pay", "약속한 원고료 · 세전", "원/편"))
    elif slug == "premium":
        inputs.append(field("pay", "수수료를 뺀 구독료", "원/건"))
    elif slug == "futsal":
        inputs.append(field("pay", "한 경기 진행비 · 세전", "원/회"))
    elif slug == "resale":
        inputs.append(field("pay", "수수료와 부가세 뺀 정산액", "원/켤레"))
    elif slug == "store":
        inputs.append(field("pay", "한 번 일하고 받는 세전 급여", "원/회"))
    elif slug == "home":
        inputs.append(field("pay", "이용료를 빼고 적립된 금액", "원/팀"))
    elif slug == "caddie":
        inputs.append(field("pay", "하루 캐디피 합계", "원/일"))
    elif slug == "course":
        inputs.append(field("pay", "한 건 팔 때 강사 몫", "원/건"))
    elif slug == "art":
        inputs.append(field("pay", "수수료를 뺀 그림값", "원/건"))
        inputs.append(field("prior", "지난달까지 남은 수익금", "원"))
    elif slug == "stay":
        inputs.append(field("pay", "수수료 등을 뺀 숙박료", "원/팀"))
    elif slug in {"handler", "market", "serial", "shopper", "snap", "used"}:
        inputs.append(field("pay", {"handler": "세전 보상", "market": "결제 수수료 뺀 판매가", "serial": "수수료와 부가세 뺀 작가 몫",
                                    "shopper": "현금 조사비", "snap": "공제 전 촬영비",
                                    "used": "수수료·배송비 뺀 정산액"}[slug], "원/" + unit))
    elif slug in {"focus", "flex"}:
        inputs.append(field("pay", "현금 사례비" if slug == "focus" else "하루 배송비 중 내 몫", "원/" + unit))
    elif slug == "ebook":
        inputs.append(field("pay", "한 권당 작가 몫", "원/권"))
    elif slug == "notion":
        inputs.extend([field("price", "개당 판매가", "달러", .99, 9999, .01),
                       field("rate", "환율", "원/달러", 1, 100000, .01)])
    else:
        inputs.append(field("pay", "공제 전 일급" if slug in {"exam", "wedding", "event", "warehouse", "extra", "milk"} else "수수료 뺀 정산액", "원/" + unit))
    inputs.extend([field("cost", {"bmart": "왕복 교통비", "cafeteria": "왕복 교통비",
                                  "checkout": "교통비와 직접 내는 세탁비",
                                  "archive": "교통비와 식비 등", "voice": "녹음 한 번당 지출", "bottle": "따로 든 교통비 등",
                                  "sunday": "교통비 등",
                                  "packing": "교통비와 점심값", "office": "왕복 교통비 등",
                                  "pcclean": "왕복 교통비", "slides": "건마다 드는 비용",
                                  "haul": "교통비·건별 보험료 등", "proofread": "주문마다 쓰는 비용",
                                  "dish": "왕복 교통비", "cardnews": "유료 사진 등 건별 비용",
                                  "giftdesk": "왕복 교통비", "invite": "인쇄·스티커·포장·택배비", "dress": "왕복 교통비", "mingle": "왕복 교통비", "tutor": "중개료와 교통비", "scooter": "기름값과 주차비", "scrub": "실과 포장비",
                                  "carwash": "기름값 등 직접 지출", "sponsor": "취재·교통비 등", "premium": "결제 한 건당 추가 지출",
                                  "futsal": "왕복 교통비", "resale": "매입비와 포장·택배비",
                                  "store": "왕복 교통비", "home": "청소·소모품 등 추가 지출",
                                  "caddie": "하루 교통비 등 지출", "milk": "기름값 등 하루 지출", "stay": "세탁·소모품비와 공과금",
                                  "handler": "귀가 교통비 등 내 지출", "market": "재료비와 포장비",
                                  "shopper": "내가 부담하는 비용", "snap": "왕복 교통비 등", "used": "매입비와 포장비",
                                  "extra": "교통비 등 하루 비용", "focus": "왕복 교통비 등", "flex": "기름값 등 내 부담액"}.get(slug, "하루 추가 비용" if unit == "일" else "건별 비용"), "원/" + unit),
                   field("fixed", {"bmart": "그 밖의 월 지출", "cafeteria": "보건증 발급비 등 월 지출",
                                   "checkout": "그 밖의 월 지출",
                                   "archive": "그 밖의 월 지출", "voice": "장비와 송금 등 한 달 비용", "bottle": "그 밖의 월 지출",
                                   "sunday": "그 밖의 월 지출",
                                   "packing": "그 밖의 월 지출", "office": "견적에 쓴 비용 등",
                                   "pcclean": "한 달 청소용품비", "slides": "한 달 견적 비용 등",
                                   "haul": "월 보험료·관리비·앱 사용료", "proofread": "광고비 등 한 달 지출",
                                   "cardnews": "디자인 도구 등 월 지출",
                                   "invite": "재인쇄 등 월 추가 지출", "dress": "준비물 등 월 추가 비용", "carwash": "장비 구입 등 월 지출", "course": "장비·프로그램 등 월 지출", "market": "월 참가비와 교통비", "shirts": "샘플비 등 월 고정비"}.get(slug, "월 고정비"), "원"),
                   field("base", {"bmart": "공고 확인과 지원", "cafeteria": "공고 찾기와 연락",
                                  "checkout": "일정 확인과 연락",
                                  "archive": "공고 찾기와 연락", "voice": "신청과 안내 확인", "bottle": "헛걸음 등 더 쓴 시간",
                                  "sunday": "공고 확인과 지원",
                                  "packing": "공고 확인과 지원", "office": "수강생 모집과 연락",
                                  "pcclean": "용품 구입과 일정 조율", "slides": "견적 보내는 시간",
                                  "haul": "예약 확인", "proofread": "홍보와 계약 전 문의",
                                  "dish": "일정 조율", "cardnews": "홍보와 주문으로 이어지지 않은 상담",
                                  "giftdesk": "구직과 일정 조율", "invite": "한 달 홍보 시간", "dress": "월 조율·교육 시간", "mingle": "월 구직·일정 조율 시간", "tutor": "학생을 찾고 상담한 시간", "scooter": "앱 확인·출발과 귀가", "scrub": "사진 촬영·판매 글 작성",
                                  "carwash": "일정·물품 준비와 교육", "sponsor": "공고 검색·지원 시간", "premium": "한 달 집필·수정 시간",
                                  "futsal": "일정 찾는 시간", "resale": "구매와 시세 확인 시간",
                                  "store": "월 추가 시간", "home": "월 문의 응대·답사 시간",
                                  "course": "강의 제작·홍보·관리 시간", "art": "홍보·문의 응대 시간", "stay": "예약 일정 관리 시간",
                                  "handler": "앱에서 일감을 찾은 시간", "market": "준비·제작·방문·판매 시간",
                                  "serial": "집필·수정·홍보 시간", "focus": "월 신청·통화·사전 준비 시간"}.get(slug, "월 추가 시간"), "시간", 0, 744, .01)])
    if "prep" in cfg:
        inputs.append(field("prep", {"bmart": "왕복 이동과 무급 휴게", "cafeteria": "왕복 이동",
                                     "checkout": "왕복 이동",
                                     "archive": "왕복 이동", "voice": "대기와 마이크 점검",
                                     "sunday": "왕복 이동",
                                     "packing": "왕복 이동",
                                     "pcclean": "왕복 이동",
                                     "haul": "첫 차까지 이동·마지막 차에서 귀가", "proofread": "상담·파일 확인",
                                     "dish": "왕복 이동", "cardnews": "상담·자료 준비",
                                  "giftdesk": "예식장 왕복 이동", "invite": "주문 상담·연락", "dress": "예식장 왕복 이동", "mingle": "행사장 왕복 이동", "tutor": "수업 준비와 왕복 이동", "scrub": "연락과 전달", "carwash": "이동·차 찾기", "futsal": "왕복 이동", "store": "출퇴근 이동", "home": "촬영 전후 집 정리",
                                     "caddie": "왕복 이동", "milk": "배달 전후 이동", "shopper": "왕복 이동", "snap": "왕복 이동·파일 전달",
                                     "extra": "왕복 이동", "focus": "왕복 이동", "flex": "이동·대기·반납", "pet": "왕복 이동", "event": "왕복 이동", "warehouse": "왕복 이동·대기"}.get(slug, "상담·자료 준비"), "분/" + unit, 0, 10080))
    inputs.append(field("job", duration_label, "분/" + unit, int(slug in {"pet", "cleaning", "excel", "products", "exam", "typing", "wedding", "korean", "delivery", "event", "warehouse", "focus", "flex", "extra", "snap", "shopper", "handler", "milk", "art", "stay", "caddie", "store", "home", "futsal", "carwash", "sponsor", "scooter", "scrub", "tutor", "dress", "mingle", "giftdesk", "invite", "dish", "cardnews", "haul", "proofread", "pcclean", "slides", "packing", "office", "sunday", "voice", "archive", "bottle", "checkout", "cafeteria", "bmart"}), 10080))
    if "extra" in cfg:
        inputs.append(field("extra", "연락·일지" if slug == "pet" else "수정·납품", "분/" + unit, 0, 10080))
    return "".join(inputs)


def _pet_rates():
    buttons = "".join(
        f'<button type="button" data-pet-fee="{fee}" data-pet-time="{duration}">{duration}분 · {cats}마리</button>'
        for duration, cats, fee in ((30, 1, 12000), (30, 2, 16000), (60, 1, 17600), (60, 2, 23200)))
    return f'<div class="m-pets" role="group" aria-label="펫봄 고양이 돌봄 예시">{buttons}</div>'


# Use the same editable fields as the full settings. A choice changes just one assumption.
ASSUMPTIONS = {
    "expert": ("base", "예약 관리까지 한 주에 몇 시간 쓰나요?",
               ((8, "주 2시간", "4주에 8시간"), (16, "주 4시간", "4주에 16시간"))),
    "local": ("base", "물건을 골라 올리고 건네기까지 얼마나 걸리나요?",
              ((4, "주 1시간", "4주에 4시간"), (8, "주 2시간", "4주에 8시간"))),
    "laundry": ("base", "한 번 다녀오는 데 얼마나 걸리나요?",
                ((13, "왕복 30분", "관리 포함 월 13시간"), (25, "왕복 3시간 반", "관리 포함 월 25시간"))),
    "office": ("job", "자료 준비와 왕복을 합친 한 번의 수업 시간",
               ((225, "30분 연장", "3시간 45분"), (195, "정시 종료", "3시간 15분"))),
    "pcclean": ("job", "일당이 같을 때 하루 청소 시간",
                ((120, "두 시간", "120분"), (180, "세 시간", "180분"))),
    "paperbook": ("pay", "정가 1만 8천 원인 두 책의 권당 인세",
                  ((1800, "실용서 추정", "1,800원"), (2700, "시집 실적", "2,700원"))),
    "boardclass": ("fixed", "수업하는 달에 쓰는 돈",
                   ((12000, "교통비만", "12,000원"), (42000, "게임까지 구입", "42,000원"))),
    "cardnews": ("pay", "다섯 장을 만들어 받는 돈 · 수수료 제외",
                 ((78330, "장당 2만 원", "78,330원"), (117495, "장당 3만 원", "117,495원"))),
    "dance": ("fixed", "월세와 관리비 등 한 달 지출",
              ((1500000, "홍대 예시", "150만 원"), (2500000, "이태원 예시", "250만 원"))),
    "giftdesk": ("cost", "예식 한 건에 든 왕복 교통비",
                 ((3000, "3천 원", "왕복"), (10000, "1만 원", "왕복"), (20000, "2만 원", "왕복"))),
    "invite": ("fixed", "보내기 전 100장을 내 돈으로 다시 찍는다면",
               ((0, "다시 안 찍음", "0원"), (62950, "한 번 더 인쇄", "62,950원"))),
    "kakao": ("fixed", "그림 앱 등에 쓴 한 달 비용",
              ((0, "0원", "무료 도구"), (10000, "1만 원", "한 달"), (30000, "3만 원", "한 달"))),
    "dress": ("cost", "예식 한 건에 든 왕복 교통비",
              ((4000, "4천 원", "왕복"), (10000, "1만 원", "왕복"), (20000, "2만 원", "왕복"))),
    "mingle": ("cost", "갈 때 버스비 1,500원을 포함한 왕복 교통비",
               ((3000, "귀가도 버스", "3,000원"), (16500, "귀가는 택시", "16,500원"))),
    "consign": ("fixed", "주문이 그대로일 때 한 달 광고비만 바꾸면",
                ((0, "광고 없음", "0원"), (484051, "판매자 기록", "484,051원"), (584051, "10만 원 더", "584,051원"))),
    "scooter": ("cost", "다섯 대를 옮기는 날의 기름값",
                ((500, "하루 2,500원", "대당 500원"), (1000, "하루 5천 원", "대당 1천 원"))),
    "scrub": ("pay", "실제로 팔린 두 가격을 비교해 보세요",
              ((3000, "한 개에", "3천 원"), (2500, "한 개에", "2,500원"))),
    "carwash": ("cost", "한 대당 기름값을 바꿔 보세요",
                ((2000, "가까운 곳", "2천 원"), (4000, "먼 곳", "4천 원"))),
    "sponsor": ("pay", "11월 모집 글에 나온 하루 방문자 조건과 원고료",
                ((5000, "500명 이상", "한 편에 5천 원"), (10000, "1천 명 이상", "한 편에 1만 원"))),
    "premium": ("base", "4주 동안 글을 쓰는 시간",
                ((8, "매주 한 편", "총 8시간"), (16, "매주 두 편", "총 16시간"))),
    "futsal": ("cost", "구장까지 왕복 교통비",
               ((3000, "대중교통", "3천 원"), (0, "걸어서", "0원"))),
    "resale": ("pay", "한 켤레 판매가와 수수료를 뺀 정산액",
               ((184050, "20만 원", "184,050원"), (179380, "19만 5천 원", "179,380원"),
                (174710, "19만 원", "174,710원"))),
    "app": ("fixed", "애플 개발자 연회비를 한 달씩 나누면",
            ((10750, "이 앱들에 반영", "월 10,750원"), (0, "다른 앱에서 부담", "0원"))),
    "imports": ("fixed", "프로그램·주소 대여 등 월 비용",
                ((500000, "장부 비교 예시", "50만 원"), (0, "따로 쓴 돈 없음", "0원"))),
    "course": ("base", "강의 제작과 홍보·관리에 쓴 시간",
               ((20, "녹화한 달", "20시간"), (2, "관리만 한 달", "2시간"))),
    "milk": ("job", "하루 배달에 걸리는 시간", ((240, "공고 평균", "4시간"), (300, "한 시간 더", "5시간"))),
    "market": ("fixed", "왕복 교통비가 5천 원일 때", ((35000, "참가비 3만 원", "총 35,000원"), (5000, "참가비 무료", "총 5,000원"))),
    "serial": ("pay", "1천 원에 한 번 팔 때 작가 몫", ((857, "공유 링크만", "857원"), (670, "검색·추천", "670원"))),
    "shopper": ("prep", "교통비가 같아도 거리가 멀다면", ((40, "가까운 매장", "왕복 40분"), (100, "먼 매장", "왕복 100분"))),
    "used": ("pay", "5천 원에 한 권씩 팔 때 정산액", ((4500, "구매자가 배송비 부담", "4,500원"), (1200, "내가 배송비 부담", "1,200원"))),
    "label": ("base", "설명을 읽고 연습하는 시간도 더해 보세요",
              ((20, "작업만", "20시간"), (24, "준비 4시간 추가", "총 24시간"))),
    "vend": ("fixed", "이번 달에 기계를 옮긴다면",
             ((550000, "기본 비용", "55만 원"), (950000, "이전비 40만 원 추가", "95만 원"))),
    "video": ("fixed", "한 달 동안 편집에 쓴 돈",
              ((0, "무료 도구 사용", "0원"), (20000, "유료 도구 사용", "2만 원"))),
    "extra": ("job", "오전 10시에 모여서 몇 시에 끝나나요?",
              ((540, "저녁 7시", "예정대로"), (660, "밤 9시", "같은 일급 가정"))),
    "room": ("fixed", "한 달에 나간 돈",
             ((830000, "월세·공과금 등", "83만 원"), (930000, "청소비 등 10만 원 추가", "93만 원"))),
    "ebook": ("base", "이번 달에 책에 쓴 시간",
              ((2, "출간 후 홍보만", "2시간"), (22, "집필도 20시간", "총 22시간"))),
    "focus": ("prep", "같은 좌담회에 다녀오는 시간",
              ((180, "왕복 3시간", "멀리 갈 때"), (60, "왕복 1시간", "가까울 때"))),
    "flex": ("prep", "배송 외에 더 드는 시간",
             ((60, "반납과 귀가만", "1시간"), (120, "출근까지 포함", "2시간"))),
    "stickers": ("fixed", "이번 달 작업에 따로 쓴 돈",
                 ((0, "추가 지출 없음", "0원"), (20000, "도구 이용료", "2만 원"))),
    "event": ("cost", "하루 왕복 교통비",
              ((3000, "대중교통", "3,000원"), (0, "추가 지출 없음", "0원"))),
    "warehouse": ("prep", "하루 출퇴근과 셔틀 대기 시간",
                  ((60, "왕복 1시간", "대기 포함"), (120, "왕복 2시간", "대기 포함"))),
    "driver": ("fixed", "여덟 번 귀가하는 교통비만 든다면",
               ((16000, "매번 버스", "16,000원"), (32000, "하루만 택시", "32,000원"))),
    "affiliate": ("fixed", "이번 달 비용이 후기용 물건값뿐이라면",
                  ((0, "쓰던 물건", "0원"), (20000, "새로 산 물건", "20,000원"))),
    "survey": ("base", "한 달에 20일 참여했다면",
               ((2, "하루 6분", "총 2시간"), (3, "하루 9분", "총 3시간"))),
}


def _assumptions(slug):
    if slug == "bmart":
        return """<p class="m-label">같은 12시간을 며칠에 나눠 일할까요?</p>
        <div class="m-buttons m-months" role="group" aria-label="유급 12시간을 채우는 근무 일정">
        <button type="button" data-assumption="pay" data-value="41280" data-job="240" data-quantity="3">4시간 세 번<br>밤 10시까지</button>
        <button type="button" data-assumption="pay" data-value="61920" data-job="360" data-quantity="2">6시간 두 번<br>주말 낮</button>
        <button type="button" data-assumption="pay" data-value="43860" data-job="240" data-quantity="3">4시간 세 번<br>밤 10시 반까지</button>
        </div>"""
    if slug == "archive":
        return """<p class="m-label">어느 시간대에 일할 수 있나요?</p>
        <div class="m-buttons m-choices" role="group" aria-label="현장에 머무는 시간과 일당">
        <button type="button" data-assumption="pay" data-value="50000" data-job="90">한낮 90분<br>5만 원</button>
        <button type="button" data-assumption="pay" data-value="100000" data-job="540">오전 9시~오후 6시<br>10만 원</button>
        </div>"""
    if slug == "voice":
        return """<p class="m-label">녹음 전 대기와 준비가 길어지면</p>
        <div class="m-buttons m-choices" role="group" aria-label="15분 녹음 전 준비 시간과 저녁 여덟 번 동안의 녹음 횟수">
        <button type="button" data-assumption="prep" data-value="5" data-quantity="24" data-job="15">5분 대기·준비<br>하루 3회씩</button>
        <button type="button" data-assumption="prep" data-value="15" data-quantity="16" data-job="15">15분 대기·준비<br>하루 2회씩</button>
        </div>
        <p class="m-label">마이크를 새로 사야 하나요?</p>
        <div class="m-buttons m-choices" role="group" aria-label="장비를 사는 달과 이미 가진 달의 지출">
        <button type="button" data-assumption="fixed" data-value="0">이미 있어요<br>0원</button>
        <button type="button" data-assumption="fixed" data-value="39000">이번 달 구입<br>39,000원</button>
        </div>"""
    if slug == "bottle":
        return """<p class="m-label">하루에 몇 개를 넣었나요?</p>
        <div class="m-buttons m-months" role="group" aria-label="투명 페트병 하루 인정 수량과 적립액">
        <button type="button" data-assumption="pay" data-value="100">10개<br>100원</button>
        <button type="button" data-assumption="pay" data-value="300">30개<br>300원</button>
        <button type="button" data-assumption="pay" data-value="500">50개<br>500원</button>
        </div>"""
    if slug == "closet":
        return """<p class="m-label">한 벌에 얼마씩 팔렸나요?</p>
        <div class="m-buttons m-months" role="group" aria-label="한 벌의 판매 가격과 현금 정산액">
        <button type="button" data-assumption="pay" data-value="1800">1만 원<br>정산 1,800원</button>
        <button type="button" data-assumption="pay" data-value="10600">2만 원<br>정산 10,600원</button>
        <button type="button" data-assumption="pay" data-value="19400">3만 원<br>정산 19,400원</button>
        </div>
        <p class="m-label">지난달에 맡긴 다른 옷은 어떻게 할까요?</p>
        <div class="m-buttons m-choices" role="group" aria-label="판매 도중 철회할 때의 비용">
        <button type="button" data-assumption="fixed" data-value="0">계속 판매<br>0원</button>
        <button type="button" data-assumption="fixed" data-value="9000">한 벌 회수<br>9,000원</button>
        </div>"""
    if slug == "tutor":
        lessons = (("첫 달 8회", 160000, 56000, 480, 360),
                   ("첫 달 4회", 80000, 48000, 240, 180),
                   ("다음 달 8회", 160000, 16000, 480, 360))
        buttons = "".join(f'<button type="button" data-assumption="pay" data-value="{pay}" data-cost="{cost}" '
                          f'data-job="{job}" data-prep="{prep}">{label}</button>'
                          for label, pay, cost, job, prep in lessons)
        return ('<p class="m-label">학생 한 명당 수업 횟수</p>'
                f'<div class="m-buttons m-months" role="group" aria-label="월별 수업 조건">{buttons}</div>')
    if slug == "home":
        return """<p class="m-label">한 팀이 빌린 시간과 이용료를 뺀 금액</p>
        <div class="m-buttons m-choices" role="group" aria-label="촬영 시간과 적립액 선택">
        <button type="button" data-assumption="pay" data-value="59400" data-job="180">3시간<br>59,400원</button>
        <button type="button" data-assumption="pay" data-value="178200" data-job="540">9시간<br>178,200원</button>
        </div>"""
    if slug == "store":
        return """<p class="m-label">퇴근 시각과 왕복 교통비</p>
        <div class="m-buttons m-months" role="group" aria-label="3시간 근무 후 밤 10시 퇴근과 야간 가산을 받는 밤 11시 퇴근 비교">
        <button type="button" data-assumption="pay" data-value="32100" data-cost="2000" data-job="180">밤 10시<br>2천 원</button>
        <button type="button" data-assumption="pay" data-value="37450" data-cost="2000" data-job="180">밤 11시<br>2천 원</button>
        <button type="button" data-assumption="pay" data-value="37450" data-cost="10000" data-job="180">밤 11시<br>1만 원</button>
        </div>
        <p class="fine">2027년 통상시급 10,700원으로 3시간 일하는 예시예요. 밤 11시 퇴근은 상시 근로자 5인 이상 사업장에서 야간 가산 5,350원을 받는 조건이에요.</p>"""
    if slug == "caddie":
        return """<p class="m-label">하루에 맡은 팀과 골프장에 머문 시간</p>
        <div class="m-buttons m-choices" role="group" aria-label="하루 캐디피와 골프장에 머문 시간">
        <button type="button" data-assumption="pay" data-value="160000" data-job="330">한 팀 · 16만 원<br>5시간 30분</button>
        <button type="button" data-assumption="pay" data-value="320000" data-job="660">두 팀 · 32만 원<br>11시간</button>
        <button type="button" data-assumption="pay" data-value="120000" data-job="330">한 팀 · 12만 원<br>5시간 30분</button>
        <button type="button" data-assumption="pay" data-value="240000" data-job="660">두 팀 · 24만 원<br>11시간</button>
        </div>"""
    if slug == "art":
        return """<p class="m-label">한 달에 그림 작업을 네 시간 한다면</p>
        <div class="m-buttons m-choices" role="group" aria-label="수정 시간에 따라 한 달에 마치는 주문 수">
        <button type="button" data-assumption="job" data-value="60" data-quantity="4">한 건에 60분<br>4건 완료</button>
        <button type="button" data-assumption="job" data-value="90" data-quantity="2">수정까지 90분<br>2건 완료</button>
        </div>"""
    if slug == "stay":
        return """<p class="m-label">금·토요일 4주를 모두 채우면</p>
        <div class="m-buttons m-choices" role="group" aria-label="8박을 채운 달">
        <button type="button" data-assumption="pay" data-value="116130" data-cost="10000" data-quantity="4">2박씩 4팀<br>총 8박</button>
        <button type="button" data-assumption="pay" data-value="58065" data-cost="8000" data-quantity="8">1박씩 8팀<br>총 8박</button>
        </div>
        <p class="m-label">마지막 주에 금요일만 예약할 손님이 있다면</p>
        <div class="m-buttons m-choices" role="group" aria-label="하루만 묵으려는 손님을 받을 때의 차이">
        <button type="button" data-assumption="pay" data-value="116130" data-cost="10000" data-quantity="3">2박씩 3팀<br>총 6박</button>
        <button type="button" data-assumption="pay" data-value="58065" data-cost="8000" data-quantity="7">1박씩 7팀<br>총 7박</button>
        </div>"""
    if slug == "handler":
        return """<p class="m-label">차를 어디에 반납하나요?</p>
        <div class="m-buttons m-choices" role="group" aria-label="반납 장소별 보상과 교통비, 소요 시간">
        <button type="button" data-assumption="pay" data-value="7000" data-cost="0" data-job="60">집 근처<br>7천 원 · 60분</button>
        <button type="button" data-assumption="pay" data-value="8000" data-cost="2000" data-job="80">버스로 귀가<br>8천 원 · 80분</button>
        </div>"""
    if slug == "packing":
        return """<p class="m-label">일당과 점심 제공 여부</p>
        <div class="m-buttons m-choices" role="group" aria-label="하루 일당과 교통비·식비, 현장에 머문 시간 선택">
        <button type="button" data-assumption="pay" data-value="95000" data-cost="8000" data-job="420">다이어리 95,000원<br>점심 각자 부담</button>
        <button type="button" data-assumption="pay" data-value="82500" data-cost="3000" data-job="510">화장품 82,500원<br>점심 제공</button>
        </div>"""
    if slug == "slides":
        return """<p class="m-label">4주 동안 작업에 32시간을 쓸 때</p>
        <div class="m-buttons m-choices" role="group" aria-label="건당 작업비와 작업 시간, 한 달 주문 건수 선택">
        <button type="button" data-assumption="pay" data-value="150000" data-job="945" data-quantity="2">건당 15만 원<br>15시간 45분씩 2건</button>
        <button type="button" data-assumption="pay" data-value="100000" data-job="1200" data-quantity="1">건당 10만 원<br>약 20시간 1건</button>
        </div>"""
    if slug == "haul":
        return """<p class="m-label">차를 넘기고 집에 오는 방법 · 하루 교통비</p>
        <div class="m-buttons m-choices" role="group" aria-label="하루 운송료와 교통비 선택">
        <button type="button" data-assumption="pay" data-value="90000" data-cost="35000">버스로 복귀<br>35,000원</button>
        <button type="button" data-assumption="pay" data-value="180600" data-cost="15000">한 대 더 운전<br>15,000원</button>
        </div>"""
    if slug == "proofread":
        return """<p class="m-label">4주에 24시간을 쓸 때 작업별 주문 수</p>
        <div class="m-buttons m-choices" role="group" aria-label="정산액과 건당 교정 시간, 월 주문 건수를 함께 바꾸기">
        <button type="button" data-assumption="pay" data-value="46998" data-job="135" data-quantity="8">기본 교정<br>3시간씩 8건</button>
        <button type="button" data-assumption="pay" data-value="78330" data-job="315" data-quantity="4">문장까지<br>6시간씩 4건</button>
        </div>"""
    if slug == "dish":
        return """<p class="m-label">2026년 11월 공고의 근무 시간과 하루 급여</p>
        <div class="m-buttons m-choices" role="group" aria-label="근무 시간과 하루 급여">
        <button type="button" data-assumption="pay" data-value="31500" data-job="180">피크반 3시간<br>31,500원</button>
        <button type="button" data-assumption="pay" data-value="63000" data-job="420">마감반 7시간<br>63,000원</button>
        </div>"""
    if slug == "snap":
        # The listed rate and duration change together. Leave travel and transfer time alone.
        return """<p class="m-label">공고에 나온 촬영 시간과 보수</p>
        <div class="m-buttons m-choices" role="group" aria-label="공고에 나온 촬영 시간과 보수">
        <button type="button" data-assumption="pay" data-value="70000" data-job="90">90분 촬영<br>7만 원</button>
        <button type="button" data-assumption="pay" data-value="80000" data-job="120">2시간 촬영<br>8만 원</button>
        </div>"""
    if slug not in ASSUMPTIONS:
        return ""
    key, caption, options = ASSUMPTIONS[slug]
    layout = "m-months" if len(options) == 3 else "m-choices"
    buttons = "".join(
        f'<button type="button" data-assumption="{key}" data-value="{value}">{label}<br>{total}</button>'
        for value, label, total in options)
    choices = (f'<p class="m-label">{caption}</p>'
               f'<div class="m-buttons {layout}" role="group" aria-label="{caption}">{buttons}</div>')
    if slug == "carwash":
        choices += """<p class="m-label">이번 달에 장비값을 전액 쓴다면</p>
        <div class="m-buttons m-choices" role="group" aria-label="돌려받지 않는 장비값 가정">
        <button type="button" data-assumption="fixed" data-value="0">내 장비 사용<br>0원</button>
        <button type="button" data-assumption="fixed" data-value="250000">장비값 지출<br>25만 원</button>
        </div><p class="fine">돌려받는 보증금은 지출에서 빼세요. 장비값을 고르면 월 지출이 해당 금액으로 바뀌어요.</p>"""
    return choices


def _comparison():
    return """<details id="monthCompare"><summary>다른 투잡의 월수입과 비교</summary><div class="inside">
  <p class="fine" id="compareMode"></p><div id="compareRows"></div>
</div></details>"""


def _clip_points(cfg):
    # Separate non-withdrawable rewards from cash, without manufacturing a price per video.
    fields = "".join(
        f'<label>{period}<input type="number" data-period="{i}" min="0" max="999" value="{n}" '
        f'inputmode="numeric" step="1" required autocomplete="off"><span></span></label>'
        for i, (period, n) in enumerate(zip(("1~10일", "11~20일", "21일~말일"), (0, 0, 9))))
    return f"""<div id="calculator" class="m-clip" role="region" aria-labelledby="monthTitle">
<div class="m-header"><b id="monthTitle">월 활동비 계산기</b>
<button type="button" id="openMonthlyCompare" aria-controls="monthCompare">다른 일과 비교 ↓</button></div>
<p class="fine">{escape(cfg['note'])}</p>
<div class="m-modes" role="group" aria-label="보상 기준">
<button type="button" data-clip-type="video" aria-pressed="true">동영상</button>
<button type="button" data-clip-type="post" aria-pressed="false">사진과 글</button></div>
<div id="clipPrompt" class="m-label"></div>
<div class="m-buttons m-patterns" role="group" aria-label="올리는 시기 바꾸기">
<button type="button" data-pattern="1">월말에 몰아서</button>
<button type="button" data-pattern="2">두 번에 나눠서</button>
<button type="button" data-pattern="3">세 번에 나눠서</button>
</div>
<div class="m-periods" role="group" aria-label="기간별로 올린 개수">{fields}</div>
<div id="monthlyOutput" role="status" aria-live="polite" aria-atomic="true">
<p id="monthError" hidden>기간마다 0부터 999까지 정수를 입력해 주세요.</p>
<div id="monthValues" hidden>
<div class="m-headline"><div><span>이달의 기본 활동비</span><b id="monthlyPoints"></b></div>
<div><span>기준을 채운 기간</span><b id="clipCount"></b></div></div>
<p id="basis" class="fine"></p></div>
<noscript>계산기를 쓰려면 자바스크립트를 켜 주세요.</noscript></div>
<p id="clipGoal" class="fine"></p><p id="storageNote" class="fine" hidden></p>
{_comparison()}
<nav class="m-links" aria-label="계산 근거"><a href="#demand">기간별 기준</a><a href="#pay">활동비 확인</a><a href="#evidence">자료 출처</a></nav>
</div>"""


def render(meta):
    slug = meta["slug"]
    cfg = meta["calc"]
    if cfg.get("kind") == "clip-points":
        return _clip_points(cfg)
    unit = escape(cfg["unit"])
    measure, presets, _, fees, hint = OPTIONS.get(slug, DEFAULT_OPTIONS)
    amount = unit == "원"
    management_time = slug in {"laundry", "parking", "study", "towncar", "dance", "cafe"}
    particle = "으로" if (amount and slug not in {"affiliate", "label", "ice", "study", "cafe", "laundry", "bungeo"}) or measure in {"판매량", "판매 수익", "확정 수익"} else "로"
    volumes = "".join(f'<button type="button" data-volume="{v}">{v:,}{unit}</button>' for v in presets)
    if amount:
        math_notes = "이번 달에 생긴 수입에서 이번 달 비용만 빼요. 시간당 금액은 그 결과를 이번 달에 쓴 시간으로 나눠요."
        if "threshold" in cfg:
            math_notes += " 계좌 지급 기준을 따질 때는 개인 비용을 빼기 전 수입에 지난달 잔액을 더해요."
        goal_notes = "목표액에 이번 달 비용을 더하면 필요한 수입이 돼요. 건마다 금액이 달라 필요한 작업량과 시간은 알 수 없어요."
    else:
        math_notes = "한 건의 정산액에서 건별 비용을 빼고 완료 수량을 곱해요. 월 고정비는 한 번만 빼요. 시간당 금액은 세전 월수입을 총시간으로 나눠요."
        goal_notes = "목표를 정하면 월 고정비를 더해 건당 남는 돈으로 나누고 수량은 올림해요. 원화는 합산한 뒤 반올림하고, 부족액은 원 단위로 올려요."
    if unit == "일":
        math_notes = "일급에서 하루에 드는 비용을 뺀 뒤 일한 날 수를 곱해요. 월 고정비는 한 번만 빼요. 시간당 금액은 세전 월수입을 총시간으로 나눠요."
        goal_notes = "목표에 월 고정비를 더한 뒤 하루에 남는 돈으로 나눠요. 나머지가 있으면 하루 더 일해야 해요."
    if slug == "bmart":
        math_notes = "일당에서 왕복 교통비를 빼고 출근 횟수를 곱해요. 급여를 받는 시간에 오가는 시간과 무급 휴게 시간을 더해요."
        goal_notes = "목표액과 그달 추가 비용을 합해 한 번 출근하고 남는 돈으로 나눠 올려요. 실제로 근무가 확정된 날을 확인하세요."
    if slug in {"expert", "local"}:
        if slug == "expert":
            amounts = [("정산 없음", 0), ("2월", 25413), ("5월", 237184), ("6월", 160946)]
            math_notes = "정산액에서 이번 달에 직접 쓴 비용만 빼요. 이미 빠진 수수료는 다시 빼지 않아요."
            goal_notes = "목표액에 이번 달 비용을 더한 만큼 정산받아야 해요. 상품별 요금과 수수료가 달라 상담 건수는 계산하지 않아요."
        else:
            amounts = [("판매 없음", 0), ("8월", 86000), ("11월", 135000)]
            math_notes = "판매대금에서 이번에 물건을 파느라 쓴 돈만 빼요. 시간당 금액은 이 돈을 거래에 쓴 전체 시간으로 나눈 값이에요."
            goal_notes = "목표액에 거래 비용을 더한 만큼 받아야 해요. 이 금액에 팔 물건이 집에 남아 있는지는 따로 확인하세요."
        volumes = "".join(f'<button type="button" data-volume="{n}">{label}<br>{n:,}원</button>' for label, n in amounts)
    if slug == "cafeteria":
        math_notes = "일당에서 왕복 교통비를 빼고 일한 횟수를 곱해요. 보건증 발급비는 발급받은 달에 한 번만 넣으세요."
        goal_notes = "목표액과 그달 추가 지출을 더해 교통비를 뺀 일당으로 나눈 뒤 올려요. 그만큼 출근할 수 있는지도 확인하세요."
    if slug == "brunch":
        examples = [("매주 한 편", 9000, 0, 8), ("매주 두 편", 9000, 0, 16), ("응원 없음", 0, 10000, 8)]
        volumes = "".join(f'<button type="button" data-volume="{amount}" data-fixed="{spent}" data-base="{hours}">{label}<br>{hours}시간</button>'
                          for label, amount, spent, hours in examples)
        math_notes = "세전 응원 수입에서 글쓰기에 쓴 비용만 빼요. 정산센터에서 이미 뺀 수수료는 다시 빼지 않아요."
        goal_notes = "목표액에 지출을 더한 만큼 작가 몫이 필요해요. 필요한 글 수나 댓글 수는 알 수 없어요."
    if slug == "bungeo":
        months = [("11월 · 9일 영업", 2193700, 1174760, 45), ("12월 · 25일 영업", 5058000, 2733870, 120),
                  ("영업 전날 준비", 0, 182240, 1)]
        volumes = "".join(f'<button type="button" data-volume="{sales}" data-fixed="{spent}" data-base="{hours}">{label}</button>'
                          for label, sales, spent, hours in months)
        volumes += '<button type="button" data-volume="1230800" data-fixed="" data-base="30">주말 닷새<br>비용 직접 입력</button>'
        math_notes = "현금과 계좌이체로 받은 돈에서 현금·카드 지출을 모두 빼요. 준비만 한 예시는 첫 영업 전날의 지출과 준비 한 시간을 가정해요."
        goal_notes = "지출이 같다면 목표액에 그달 지출을 더한 만큼 팔아야 해요. 더 팔려면 재료비도 늘 수 있어요."
    if slug == "checkout":
        math_notes = "청소비에서 한 번 갈 때 드는 비용을 빼고 횟수를 곱해요. 약속을 잡는 시간과 월 지출은 한 번만 반영해요."
        goal_notes = "목표액에 월 지출을 더해 한 번 청소하고 남는 돈으로 나눠 올려요. 실제로 갈 수 있는 퇴실일을 세어 보세요."
    if slug == "live":
        options = [("후원 없음", 0), ("루키 60%", 12000), ("프로 70%", 14000)]
        volumes = "".join(f'<button type="button" data-volume="{n}">{label}<br>{n:,}원</button>' for label, n in options)
        math_notes = "후원 정산액에서 이번 달 지출을 빼요. 시청자 결제액에서 이미 뺀 수수료와 부가세는 다시 빼지 않아요."
        goal_notes = "목표액에 한 달 비용을 더해 필요한 세전 후원 수입을 구해요. 후원 횟수나 방송 시간은 알 수 없어요."
    if slug == "laundry":
        months = [("1월", 5434500, 2544807), ("2월", 5152500, 2690071), ("3월", 6194500, 2480397),
                  ("4월", 6422500, 2652867), ("5월", 7258000, 2513805), ("매출 없음", 0, 1723000)]
        volumes = "".join(f'<button type="button" data-volume="{sales}" data-fixed="{spent}">{label}</button>'
                          for label, sales, spent in months)
        math_notes = "월매출에서 그달 지출을 빼요. 매출이 없을 때는 월세와 인터넷, 청소비만 남긴 가정이에요."
        goal_notes = "비용이 그대로라면 목표액에 그달 지출을 더한 만큼 팔아야 해요. 손님 수나 관리 시간은 계산하지 않아요."
    if slug == "archive":
        math_notes = "하루 일당에서 그날 쓴 비용을 빼고 출근한 날 수를 곱해요. 한 달에 한 번 쓰는 돈과 시간은 따로 계산해요."
        goal_notes = "목표액과 월 지출을 합쳐 하루에 남는 돈으로 나누고 올림해요. 그날 회사에 출근해야 하는지도 확인하세요."
    if slug == "voice":
        math_notes = "녹음료는 대화 한 번당 계산해요. 대기와 점검 시간은 녹음할 때마다 더하고 신청 시간과 마이크 비용은 한 달에 한 번만 반영해요."
        goal_notes = "목표액에 한 달 비용을 더하고 녹음 한 번에 남는 금액으로 나눠 올림해요. 매주 이틀씩 4주, 하루 한 시간에 끝낼 수 있는 횟수를 따로 확인해요."
    if slug == "bottle":
        math_notes = "1포인트를 1원으로 환산해 하루 적립액에 적립한 날 수를 곱하고 지출을 빼요. 환전은 개인 지출을 빼기 전 적립액과 이전 잔액을 더해 판단해요."
        goal_notes = "목표액에 그 밖의 월 지출을 더해 하루에 남는 돈으로 나누고 올림해요. 이전 잔액은 목표에 포함하지 않아요."
    if slug == "sunday":
        math_notes = "일당에서 교통비 등을 빼고 출근 횟수를 곱한 뒤 월 지출을 빼요. 시간에는 왕복과 휴식, 구직 시간도 더해요."
        goal_notes = "목표액에 월 지출을 더하고 하루에 남는 돈으로 나눠 올려요. 그달에 실제로 출근할 수 있는 일요일 수와 비교해 보세요."
    if slug == "closet":
        math_notes = "판매가에서 12%와 7천 원을 뺀 금액이 한 벌당 정산액이에요. 정산액에 수량을 곱하고 회수비 등을 빼요. 이미 가진 옷의 구입비는 빼지 않았어요."
        goal_notes = "목표에 회수비 등을 더해 한 벌당 정산액으로 나눠 올려요. 여섯 벌 넘게 팔려면 그만큼 옷과 준비 시간이 더 필요해요."
    if slug == "minigame":
        math_notes = "이달의 광고 수입에서 개발 도구와 홍보 등 직접 쓴 돈만 빼요. 광고 수입이 없어도 이번 달 지출과 작업 시간은 그대로예요. 처음 만든다면 개발 시간과 토스 앱 정보 검토 3~7영업일을 따로 잡으세요. 게임물관리위원회에 직접 신청하면 심의 기간 약 10~15일과 심의 수수료도 고려하세요."
        goal_notes = "목표액에 이달의 지출을 더하면 필요한 광고 수입이에요. 사용자마다 광고를 보는 횟수와 광고 단가가 달라 이용자 수는 역산하지 않아요."
    if slug == "paperbook":
        math_notes = "판매 권수에 한 권당 인세를 곱한 뒤 그달 지출을 빼요. 판매가 없어도 이미 쓴 돈과 시간은 그대로예요."
        goal_notes = "목표액에 한 달 지출을 더해 한 권당 인세로 나누고 올림해요. 책을 팔기 위해 더 필요한 홍보 시간은 직접 조정하세요."
    if slug == "boardclass":
        math_notes = "학생 수에 4주 강사료를 곱하고 그달 교통비와 게임 구입비를 빼요. 0명은 수업을 쉬는 달로 보고 시간과 비용을 모두 0으로 계산해요."
        goal_notes = "목표에 수업하는 달의 지출을 더하고 학생당 강사료로 나눠 올림해요. 두 반의 수업 시간은 그대로예요."
    if slug == "haul":
        math_notes = "수수료와 통행료를 뺀 하루 운송료에서 교통비 등 하루 비용을 빼고 일수를 곱해요. 월 비용은 한 번만 빼요."
    if slug == "dance":
        volumes = "".join(f'<button type="button" data-volume="{v}">{label}<br>{v:,}원</button>'
                          for v, label in zip(presets, ("예약 없음", "이태원 6월", "이태원 2월")))
        math_notes = "수수료를 뺀 대여 수입에서 월 지출을 빼요. 관리 시간에는 손님이 연습실을 쓴 시간을 더하지 않아요."
        goal_notes = "목표액에 월 지출을 더해요. 시간대별 대여료와 이용 시간이 달라 필요한 예약 건수는 알 수 없어요."
    if slug == "kakao":
        volumes = "".join(f'<button type="button" data-volume="{amount_}">{label}<br>{amount_:,}원</button>'
                          for amount_, label in zip(presets, ("정산 없음", "농농 11월분", "농농 5월분")))
        math_notes = "세금을 떼기 전 정산액에서 이번 달 비용만 빼요. 앞서 출시한 작품도 포함되지만 시간은 이번 달에 쓴 만큼만 나눠요."
        goal_notes = "목표액에 이번 달 비용을 더해요. 판매 건수와 필요한 작업 시간은 알 수 없어요."
    if slug == "consign":
        math_notes = "광고비를 빼기 전 수익에서 광고비 등 추가 지출을 한 번만 빼요. 시간당 금액은 세전 월수입을 일한 시간으로 나눠요."
        goal_notes = "목표에 광고비 등 추가 지출을 더해요. 주문마다 남는 돈이 달라 필요한 판매량은 알 수 없어요."
    if slug == "tutor":
        math_notes = "한 달 과외비에서 중개료와 교통비를 뺀 뒤 학생 수를 곱하고 월 고정비를 빼요. 수업 준비와 이동은 학생마다, 상담 시간은 한 달에 한 번 더해요."
        goal_notes = "목표액과 월 고정비를 합쳐 학생 한 명당 남는 돈으로 나눠요. 나머지가 있으면 학생 한 명이 더 필요해요."
    if slug == "study":
        volumes = "".join(f'<button type="button" data-volume="{n * 10000}">{n}만 원</button>' for n in (400, 600, 900))
        math_notes = "매출에서 그달에 쓴 비용을 빼요. 시간당 금액은 그 결과를 본인이 매장을 관리한 시간으로 나눠요."
        goal_notes = "목표에 운영비를 더하면 필요한 매출이 돼요. 이용권 종류와 가격에 따라 손님 수가 달라져요."
    if slug == "towncar":
        examples = (("예약 없음", 0, 100000, 1), ("9월 7건", 918355, 372760, 8),
                    ("10월 5건", 681861, 304687, 6), ("11월 8건", 636672, 280832, 9))
        volumes = "".join(f'<button type="button" data-volume="{income}" data-fixed="{spent}" data-base="{hours}">{label}</button>'
                          for label, income, spent, hours in examples)
        math_notes = "일반대여 지급액에서 내가 따로 부담한 비용을 빼요. 차를 빌려준 기간과 내가 직접 일한 시간은 달라요."
        goal_notes = "목표에 추가 비용을 더하면 필요한 대여 정산액이 돼요. 주행거리가 늘면 기름값도 다시 넣어 보세요."
    if slug == "contest":
        examples = (("2월", 33440, 0), ("3월", 0, 33440), ("4월", 8932, 33440), ("한 번 우승 가정", 624000, 0))
        volumes = "".join(f'<button type="button" data-volume="{income}" data-prior="{prior}">{label}<br>{income:,}원</button>'
                          for label, income, prior in examples)
        math_notes = "상금과 배분액에서 플랫폼 수수료를 뺀 뒤 내 지출만 한 번 더 빼요. 누적 잔액은 이번 달 출금 전 금액이에요. 개인 지출과 출금 시 공제되는 원천세는 잔액에서 빼지 않아요."
        goal_notes = "지난달까지 모은 돈은 이번 달 목표에 포함하지 않아요. 참여 횟수만으로는 당선 여부와 적립액을 알 수 없어요."
    if slug == "notes":
        months = (("1월", 1500, 0), ("2월", 1600, 1500), ("3월", 2000, 3100), ("4월", 4950, 5100))
        volumes = "".join(f'<button type="button" data-volume="{income}" data-prior="{prior}">{month}<br>{income:,}원</button>'
                          for month, income, prior in months)
        math_notes = "그달 판매자 몫에서 지출을 빼면 월수입이에요. 출금 전 잔액은 지난달 잔액에 그달 판매자 몫을 더해요. 한 번에 500원 수수료를 내고 5천 원 단위로 찾을 때를 계산해요."
        goal_notes = "이번 달에 적립돼야 할 돈은 월 목표에 지출액을 더한 금액이에요. 이전 잔액은 더하지 않아요."
    if slug == "app":
        months = (("25년 3월", 70, 0), ("25년 8월", 12152, 34468), ("26년 7월", 9492, 132398))
        volumes = "".join(f'<button type="button" data-volume="{income}" data-prior="{prior}">{month}<br>{income:,}원</button>'
                          for month, income, prior in months)
        math_notes = "월수입은 그달 광고 수입에서 비용을 빼요. 지급 기준은 달러 계정의 100달러를 14만 원으로 환산한 예시예요. 비용을 빼기 전 광고 수입에 전월 잔액을 더해 비교해요."
        goal_notes = "목표액과 한 달 치 비용을 합친 만큼 광고 수입이 필요해요. 이용자 수나 앱을 만드는 시간은 광고 수입만으로 계산하지 않아요."
    if slug == "imports":
        months = (("2월", 621494, 84), ("3월", 1019594, 93), ("4월", 908306, 90))
        volumes = "".join(f'<button type="button" data-volume="{n}" data-base="{hours}">{month}<br>{hours}시간</button>'
                          for month, n, hours in months)
        math_notes = "주문을 처리하고 남은 돈에서 이번 달 운영비만 한 번 빼요. 시간당 금액은 이 결과를 일한 시간으로 나눠요."
        goal_notes = "목표액과 월 운영비를 합한 만큼 주문에서 남아야 해요. 주문마다 남는 돈이 달라서 몇 건을 팔아야 할지는 알 수 없어요."
    if slug == "zepeto":
        math_notes = "이번 달 확정된 젬에 106달러를 곱하고 5,000으로 나눈 뒤 입력한 환율로 원화로 바꿔요. 비용은 이 금액에서 빼요. 출금 기준은 지출과 상관없이 이전 잔액과 새로 확정된 젬을 합쳐서 봐요."
        goal_notes = "목표와 비용을 합쳐 환산한 뒤 젬 단위로 올려요. 확정되는 시기와 상품별 수익이 달라 판매 건수와 작업 시간은 역산하지 않아요."
    if slug == "cafe":
        stores = (("A · 13개월", 2300000, 1150000), ("B · 13개월", 2260000, 1050000),
                  ("A · 6개월", 2180000, 1150000), ("B · 6개월", 2450000, 1050000))
        volumes = "".join(f'<button type="button" data-volume="{sales}" data-fixed="{expenses}">{label}<br>{sales // 10000}만 원</button>'
                          for label, sales, expenses in stores)
        math_notes = "월평균 매출에서 재료비를 제외하고 원 미만을 버린 뒤 월세 등 나머지 지출을 빼요. 시간당 금액은 세전 월수입을 직접 관리한 시간으로 나눠요."
        goal_notes = "목표액에 재료비 외 지출을 더한 뒤 재료비를 제외하고 남는 비율로 나눠 올림해요. 메뉴마다 가격이 달라 필요한 판매 잔 수와 시간은 계산하지 않아요."
    if slug == "ice":
        months = (("1월", 6940600, 7225878), ("6월", 10770200, 9579700), ("7월", 10889800, 9871791), ("8월", 11344600, 9050069))
        volumes = "".join(f'<button type="button" data-volume="{n}" data-fixed="{spent}">{month}</button>'
                          for month, n, spent in months)
        math_notes = "매출에서 상품 구입비를 포함한 총지출을 빼요. 시간당 금액은 그 결과를 일한 시간으로 나눠요."
        goal_notes = "목표액에 이번 달 총지출을 더한 값이 필요한 매출이에요. 판매를 늘리려면 물건도 더 사야 하는지 확인하세요."
    if slug == "petride":
        trips = (("운행 없음", 0, 0, 1), ("9월 22건", 431196, 19857, 20), ("10월 24건", 516922, 33657, 28))
        volumes = "".join(f'<button type="button" data-volume="{n}" data-fixed="{spent}" data-base="{hours}">{label}</button>'
                          for label, n, spent, hours in trips)
    if slug == "vend":
        # The last two examples share one month's sales. Only the cost of goods changes.
        labels = ("판매 없음", "기본 비용만큼", "매출의 40%", "매출의 45%")
        volumes = "".join(f'<button type="button" data-volume="{n}">{label}<br>{n:,}원</button>'
                          for n, label in zip(presets, labels))
    if slug == "driver":
        # The story compares one fixed fare on eight evenings. Only the total is editable.
        fare = 15812
        volumes = "".join(f'<button type="button" data-volume="{fare * n}">{n}건<br>{fare * n:,}원</button>'
                          for n in presets)
    if slug == "room":
        # One completed booking in these examples pays 100,000 won and needs 90 minutes.
        volumes = "".join(f'<button type="button" data-volume="{n}" data-base="{n / 100000 * 1.5:g}">'
                          f'{n // 100000}팀 · {n // 10000}{"만 " if n else ""}원</button>' for n in presets)
    if slug == "korean":
        # Regular lessons earn money. Trial lessons only add to preparation and teaching time.
        lessons = [(0, 2, "예약<br>없음"), (0, 6, "체험만<br>4회"), (2, 4, "체험 2회<br>정규 2회"),
                   (3, 3, "체험 1회<br>정규 3회"), (4, 0, "정규만<br>4회")]
        volumes = "".join(f'<button type="button" data-volume="{n}" data-base="{base}">{label}</button>'
                          for n, base, label in lessons)
    if slug == "bmart":
        payout_note = "2026년 시급 10,320원 기준이에요. 밤 10시 반까지 일하면 마지막 30분에만 50%를 더 받고, 휴게 30분은 그 전에 쓴다고 봤어요."
    elif slug == "expert":
        payout_note = "월별 버튼은 한 상담자의 정산액만 바꿔요. 그달의 실제 상담 시간과 건수는 알 수 없어요."
    elif slug == "local":
        payout_note = "처음 샀을 때 낸 돈은 빼지 않았어요. 집에 있던 물건을 팔아 돌려받은 돈을 매달 버는 급여와 구분해 주세요."
    elif slug == "cafeteria":
        payout_note = "교통비를 뺀 세전 금액이에요. 급식실에서 공제한 금액과 실제 입금액은 따로 확인하세요."
    elif slug == "brunch":
        payout_note = "한 편과 두 편 모두 월 9천 원을 정산받는 가정이에요. 응원이 없는 달에는 글쓰기에 1만 원을 썼다고 봤어요."
    elif slug == "bungeo":
        payout_note = "평일 4시간, 주말 5시간 반에 매번 청소 30분을 더했어요. 주말 닷새의 실제 지출은 알 수 없어 비워 뒀어요."
    elif slug == "checkout":
        payout_note = "같은 숙소라도 손님이 나가는 날에 따라 일하는 횟수가 달라져요. 침구 세탁과 건조가 다음 입실 전에 끝나는지도 확인하세요."
    elif slug == "live":
        payout_note = "후원 수입만 있으면 정산 내역의 ‘공급가액’을 입력하세요. 구독료도 받았다면 아래 정산 방법을 확인하세요."
    elif slug == "laundry":
        payout_note = "운영비에 청소 위탁비가 들어 있어요. 매출이 없는 예시에는 월세·청소비·인터넷 요금만 남겼어요."
    elif slug == "archive":
        payout_note = "은행 정리 사례와 종일 공고의 일당과 체류 시간이 함께 바뀌어요. 가정역 공고는 당일 지급이고 은행 일당의 입금일은 확인되지 않았어요."
    elif slug == "voice":
        payout_note = "대기 시간을 고르면 매주 이틀씩 4주 동안 몇 번 녹음할 수 있는지 계산해요. 실제 일감과 승인된 녹음 시간을 확인하세요."
    elif slug == "bottle":
        payout_note = "환전 신청 기준은 2천 포인트로 계산해요. 하루 한도와 이용 가능 여부는 방문할 곳마다 확인하세요."
    elif slug == "sunday":
        payout_note = "일한 달을 기준으로 계산해요. 급여 마감일 이후에 일한 하루치는 다음 달에 들어올 수 있어요."
    elif slug == "closet":
        payout_note = "중고 옷을 팔아 돌려받은 현금이에요. 구매 당시 옷값이나 무신사 포인트는 넣지 않았어요."
    elif slug == "minigame":
        payout_note = "토스에 사업자 정보를 등록할 기한은 같은 작업 공간의 누적 예상 수입이 5천 원이 되면 정해져요. 지급할 때는 같은 사업자의 앱을 합쳐요. 받을 돈이 5천 원 미만이면 다음으로 이월될 수 있어요."
    elif slug == "packing":
        payout_note = "두 일의 일당과 점심값, 현장에 있는 시간이 함께 바뀌어요. 공고와 실제로 출근한 날의 조건이 같은지 확인하세요."
    elif slug == "office":
        payout_note = "약속한 시간보다 30분 더 가르쳐도 수업료를 더 받지 않는 예시예요. 수강생이 다음 수업도 예약할지는 따로 확인하세요."
    elif slug == "cafe":
        payout_note = "인수 전 13개월과 그중 마지막 6개월의 월평균 매출을 비교해요. 기계를 수리한다면 재료비 외 지출에 수리비도 더하세요."
    elif slug == "pcclean":
        payout_note = "청소 시간에 왕복 이동 시간을 더해요. 한 시간 더 청소해도 일당이 같은 경우예요."
    elif slug == "slides":
        payout_note = "작업 시간에 견적을 보내는 시간도 더했어요. 두 건을 맡을 수 있어도 마감이 겹치면 일정이 빠듯할 수 있어요."
    elif slug == "paperbook":
        payout_note = "여러 서점에서 팔았다면 서점마다 판매 권수와 인세를 따로 곱한 뒤 더하세요. 같은 홍보비를 두 번 빼지 않도록 주의하세요."
    elif slug == "boardclass":
        payout_note = "수업을 쉬는 달에 게임을 미리 샀거나 준비했다면 그 비용과 시간은 따로 따져 보세요. 실제 개설 인원과 지급일은 학교에 확인하세요."
    elif slug == "proofread":
        payout_note = "작업 범위 버튼은 건당 교정 시간과 정산액, 주문 수를 함께 바꿔요. 사흘 마감이라면 한 건을 끝낼 저녁을 연달아 낼 수 있는지도 확인하세요."
    elif slug == "haul":
        payout_note = "두 경우 모두 하루 12시간으로 잡았어요. 버스를 타고 돌아오면 두 번째 차량의 운송료는 없고 교통비가 달라져요."
    elif slug == "dish":
        payout_note = "마감반은 7시간 중 1시간이 휴게 시간이에요. 예시 급여에는 별도 수당이 없어요. 막차가 끊긴다면 귀가 비용도 바꿔 보세요."
    elif slug == "cardnews":
        payout_note = "가격을 바꿔도 주문 건수는 그대로예요. 주문이 줄어드는 경우에는 건수도 바꿔 보세요."
    elif slug == "dance":
        payout_note = "이달에 번 대여료가 다음 달에 입금될 수도 있어요. 공사비와 철거비는 이 계산에 들어 있지 않아요."
    elif slug == "giftdesk":
        payout_note = "두 건을 연달아 맡기 전에는 첫 예식에서 돈을 넘기는 시각과 다음 예식의 출근 시각을 비교하세요."
    elif slug == "invite":
        payout_note = "재인쇄 버튼은 한 달에 한 번 인쇄비만 더해요. 다시 그리거나 배송하는 데 든 시간과 비용은 따로 반영하세요."
    elif slug == "kakao":
        payout_note = "세전 정산액은 지급 예정액과 달라요. 작가가 앞선 달에 쓴 시간도 따져 봐야 해요."
    elif slug == "dress":
        payout_note = "달력의 날짜는 출근한 날을 뜻해요. 같은 날 두 예식을 맡기 전에는 첫 신부를 배웅하는 시각과 다음 신부의 준비 시작 시각을 맞춰 보세요."
    elif slug == "mingle":
        payout_note = "회당 3시간 반을 모두 유급으로 계산한 예시예요. 준비와 정리 시간의 급여, 막차 시각과 실제 배정 횟수를 확인하세요."
    elif slug == "consign":
        payout_note = "버튼은 다른 추가 비용 없이 광고비만 바꿔 봐요. 광고비를 줄여도 같은 주문을 받는다는 보장은 없어요."
    elif slug == "tutor":
        payout_note = "첫 달 4회는 8회를 약속하고 4회를 미뤄도 중개료 4만 원을 그대로 내는 가정이에요. 다음 달 8회는 같은 학생과 계속 수업해서 중개료를 다시 내지 않아요."
    elif slug == "study":
        payout_note = "매출을 바꿔도 지출은 그대로예요. 개점에 든 돈을 회수하는 기간과 보증금은 계산에 들어 있지 않아요."
    elif slug == "towncar":
        payout_note = "세 정산서가 같은 차인지는 알 수 없어요. 차를 더 타면서 떨어진 중고차 가격과 사고로 인한 손해는 계산에서 빠져 있어요."
    elif slug == "scooter":
        payout_note = "이미 이 일에 쓸 수 있는 트럭이 있고 주차할 곳이 남아 있다고 가정해요. 일을 맡기 전에 운송 자격과 보험을 먼저 확인하세요."
    elif slug == "scrub":
        payout_note = "위의 월수입은 주문받은 만큼만 만든 경우예요. 열 개를 미리 떠 뒀다면 남은 수세미에도 이번 달에 재료비와 시간이 들어가요."
    elif slug == "contest":
        payout_note = "2~4월은 젬마의 거래 내역이에요. 우승 예시는 이전 잔액 없이 상금 80만 원에서 수수료 22%를 뺐어요. 통장으로 받을 때는 원천세 3.3%를 떼요."
    elif slug == "carwash":
        payout_note = "첫 달에 교육도 받으면 ‘세차비·비용·시간 바꾸기’를 열고 ‘일정·물품 준비와 교육’을 1시간에서 5시간으로 바꾸세요. 실제 입금은 2주 단위예요."
    elif slug == "sponsor":
        payout_note = "이번 달에 글을 올려 받기로 한 돈이에요. 입금일은 계약마다 달라요. 방문자 수만으로 선정 여부와 한 달 의뢰 건수를 알 수는 없어요."
    elif slug == "premium":
        payout_note = "결제 건수가 같으면 글을 두 배로 써도 구독 수입은 같아요. 구독료를 바꿨다면 수수료를 뺀 건당 정산액을 다시 넣으세요."
    elif slug == "notes":
        payout_note = "달을 누르면 그달 판매 수익과 전월 잔액이 함께 바뀌어요. 출금을 신청할 달에는 수수료 500원도 지출에 넣으세요. 실제 입금액은 세금과 출금 조건을 확인하세요."
    elif slug == "resale":
        payout_note = "선택한 가격으로 모두 팔았을 때예요. 판매가 달라지면 정산액도 다시 넣어 주세요. 미리 사 둔 두 켤레의 현금 변동은 기본 매입비와 배송비를 쓸 때만 보여요."
    elif slug == "futsal":
        payout_note = "월수입은 진행비에서 비용만 뺀 금액이에요. 걸어갈 때 시간이 달라지면 왕복 이동 시간도 바꾸세요."
    elif slug == "app":
        payout_note = "달을 고르면 광고 수입과 이전 잔액이 함께 바뀌어요. 달러당 1,400원 가정이에요. 실제 지급액은 최종 수입과 지급 보류 여부 등을 확인하세요."
    elif slug == "home":
        payout_note = "개인 호스트의 원천세를 떼기 전 금액이에요. 총시간에는 촬영 중 집에서 기다리는 시간도 들어 있어요."
    elif slug == "store":
        payout_note = "주 9시간 근무 예시예요. 점포의 상시 근로자 수와 계약에 따라 야간 가산 여부를 확인하고 급여를 조정하세요."
    elif slug == "imports":
        payout_note = "판매 대금이 들어오기 전에 물건값과 배송비를 먼저 내야 할 수 있어요. 취소와 환불도 확인하세요."
    elif slug == "caddie":
        payout_note = "일한 날에 맡은 팀을 기준으로 계산해요. 교육과 배정을 기다리는 기간은 따로 확인하세요."
    elif slug == "zepeto":
        payout_note = "현금으로 환산한 예시예요. 출금 신청 기간, 적용 환율과 수수료에 따라 실제 입금 시기와 금액은 달라져요."
    elif slug == "ice":
        payout_note = "이번 달에 사 둔 상품이 나중에 팔릴 수 있어요. 다음 주문에 쓸 돈도 남겨 두세요."
    elif slug == "petride":
        payout_note = "각각 첫 네 주에 해당하는 예시예요. 차의 가치가 떨어진 만큼이나 수리비는 따로 빼지 않았어요."
    elif slug == "course":
        payout_note = "판매된 달을 기준으로 계산해요. 환불과 실제 입금일은 정산 내역에서 확인하세요."
    elif slug == "milk":
        payout_note = "배달한 날의 일급을 한 달씩 모아 지급하는 조건이에요. 실제 입금일은 대리점에 확인하세요."
    elif slug == "art":
        payout_note = "이번 달에 생긴 수익금을 모두 남겨 둔 경우예요. 이미 출금한 금액은 잔액에서 빼고 보세요."
    elif slug == "stay":
        payout_note = "숙박을 마친 팀만 세세요. 실제 입금일은 손님이 나가는 날보다 늦을 수 있어요."
    elif slug == "market":
        payout_note = "월수입에서는 팔린 소품의 재료비와 포장비만 빼요. 아직 안 팔린 소품에도 돈을 미리 썼다면 남은 현금은 다를 수 있어요."
    elif slug == "handler":
        payout_note = "검토가 끝난 일만 넣으세요. 앱에 보이는 모든 차를 내가 맡을 수 있는 건 아니에요."
    elif slug == "serial":
        payout_note = "수수료를 빼기 전 누적 수익 1만 원부터 자동 출금을 신청할 수 있어요. 실제 지급일과 입금 조건을 확인하세요."
    elif slug == "shopper":
        payout_note = "현금 조사비가 확정된 건만 계산해요. 조사비를 받기 전에 내가 먼저 쓸 돈도 확인하세요."
    elif slug == "snap":
        payout_note = "촬영한 달과 돈이 들어오는 달이 다를 수 있어요. 배정된 날짜와 실제 지급일을 확인하세요."
    elif slug == "used":
        payout_note = "안 팔린 책을 사느라 쓴 돈은 계산에서 빼지 않아요. 이번 달에 실제로 늘어난 현금은 더 적을 수 있어요."
    elif slug == "label":
        payout_note = "일감을 신청한 달과 실제로 작업하고 돈을 받는 달이 다를 수 있어요."
    elif slug == "vend":
        payout_note = "상품 원가를 한 번만 빼세요. 수입이 없는 달에도 계약에 따라 자리 사용료가 나갈 수 있어요."
    elif slug == "video":
        payout_note = "이번 달 예상 수입이 그대로 확정된다고 가정해요. 이전 잔액과 실제 지급 시기는 따로 확인하세요."
    elif slug == "room":
        payout_note = "이용을 마친 손님의 대여료에서 환불과 수수료를 뺀 금액으로 계산해요. 월세를 내기 전에 정산금이 들어오는지도 확인하세요."
    elif slug == "ebook":
        payout_note = "이번 달 판매로 생긴 작가 몫을 계산해요. 지난달 이월액과 입금 시기는 반영하지 않아요."
    elif amount:
        payout_note = "지급 기준은 금액만 비교해요. 지급 시기와 공제액, 계좌 등록 여부에 따라 입금액이 달라질 수 있어요."
    elif unit == "일":
        payout_note = "입력한 날짜에 모두 일한다고 가정했어요. 실제로 일할 수 있는 날과 통장에 들어오는 금액은 달라질 수 있어요."
    else:
        payout_note = "입력한 물량을 모두 마쳤다고 본 계산이에요. 실제 일감이나 판매량, 이달에 입금되는 금액과는 차이가 날 수 있어요."
    volume_buttons = ""
    if volumes:
        kind = "m-buttons m-amounts" if amount else "m-buttons"
        if slug in {"expert", "notes", "contest", "towncar", "cafe", "bungeo"}:
            kind = "m-buttons m-choices"
        elif slug in {"local", "brunch", "live", "laundry", "imports", "petride", "app", "study", "consign", "kakao", "dance", "minigame"}:
            kind = "m-buttons m-months"
        volume_buttons = f'<div class="{kind}" role="group" aria-label="월 {measure} 예시">{volumes}</div>'
    goals = "".join(f'<button type="button" data-goal="{g*10000}">{g}만</button>' for g in (10, 30, 50, 100))
    return f"""<div id="calculator" role="region" aria-labelledby="monthTitle" data-measure="{measure}">
<div class="m-header"><b id="monthTitle">월수입 계산기</b><button id="openMonthlyCompare" type="button" aria-controls="monthCompare">다른 일과 비교 ↓</button></div>
<p class="fine"><strong>첫 설정</strong> · {escape(cfg["note"])}</p>
<div class="m-modes" role="group" aria-label="계산 방식">
  <button type="button" data-method="volume" aria-pressed="true">{measure}{particle} 계산</button>
  <button type="button" data-method="goal" aria-pressed="false">목표 월수입</button>
</div>
<div id="volumeBox">
  <div class="m-label"><label for="monthlyCount">이번 달 {measure}</label><span id="remembered"></span></div>
  <div class="m-field"><input type="number" id="monthlyCount" inputmode="numeric" min="0" max="{100000000 if amount else 1000000}" step="1" value="{cfg['quantity']}" required autocomplete="off"><span>{unit}</span></div>
  {'<p class="fine">아래 예시를 누르면 정규 수업 횟수와 월 추가 시간이 함께 바뀌어요. 정규만 4회인 달에는 초기 준비 시간도 뺐어요.</p>' if slug == 'korean' else ''}
  {volume_buttons}
  {_assumptions(slug)}
</div>
<div id="goalBox" hidden>
  <div class="m-label"><span>얼마를 남기고 싶나요?</span><span>현금 수입에 적용</span></div>
  <div class="m-buttons" role="group" aria-label="목표 월수입 선택">{goals}<button type="button" aria-controls="customRow" aria-expanded="false" id="customButton">직접 입력</button></div>
  <div id="customRow" class="m-field" hidden><input type="text" id="monthlyGoal" inputmode="numeric" autocomplete="off" aria-label="목표 월수입 원" maxlength="14" placeholder="금액 입력"><span>원</span></div>
</div>
<div id="monthlyOutput" role="status" aria-live="polite" aria-atomic="true">
  <p class="m-message" id="monthError" hidden></p>
  <div id="monthValues" hidden>
    <div class="m-headline"><div><span id="netLabel">{"비용 뺀 판매대금" if slug == "local" else "게시한 글 수입 · 세전" if slug == "sponsor" else "월 적립액 − 지출 · 세전" if slug == "bottle" else "월수입 · 세전"}</span><b id="monthlyNet"></b></div><div><span id="qtyLabel"></span><b id="monthlyUnits"></b></div></div>
    <p class="m-message" id="gap" hidden></p>
    <p class="fine" id="basis"></p>
    <div class="m-time"><span>{"관리 시간" if management_time else "입력한 시간" if slug == "contest" else "총시간"} <b id="monthlyHours"></b></span><span>{"관리 1시간당" if management_time else "시간당"} <b id="monthlyHourly"></b></span></div>
    <p class="m-message" hidden id="timeAlert">한 달이 31일이어도 744시간을 넘길 수 없어요. 단가와 작업 시간을 확인해 주세요.</p>
  </div>
  <noscript>계산기를 쓰려면 자바스크립트를 켜 주세요.</noscript>
</div>
<button type="button" id="clearGoal" hidden>모든 글의 목표 금액 지우기</button>
<p id="storageNote" class="fine" hidden></p>
<details id="monthSettings"><summary>{fees + "·" if fees else ""}비용·시간 바꾸기</summary><div class="inside">
  <p class="fine">{hint}</p>
  {_pet_rates() if slug == 'pet' else ''}
  <div class="m-inputs">{_settings(meta)}</div>
  <button type="button" id="resetJob">이 글의 예시 조건으로 초기화</button>
  <p class="fine">목표는 이 브라우저에 저장해요. 글별 입력값은 이 탭에서 따로 기억해요. 초기화해도 공통 목표는 유지돼요.</p>
</div></details>
<details id="monthNotes"><summary>계산 내역과 가정 보기</summary><div class="inside">
  <div id="breakdown"></div>
  <p class="fine">{math_notes}</p>
  <p class="fine">{goal_notes}</p>
</div></details>
{_comparison()}
<p class="fine">{payout_note}</p>
<nav class="m-links" aria-label="계산 근거"><a href="#demand">수입과 수요</a><a href="#pay">정산 조건</a><a href="#evidence">자료 출처</a></nav>
</div>"""
