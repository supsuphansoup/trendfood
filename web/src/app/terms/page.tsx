import type { Metadata } from "next";
import { SiteInfoPage } from "@/components/site-info-page";
import { pageMeta } from "@/data/seo";
import { OPERATOR_EMAIL, SITE_NAME } from "@/data/site";

export const metadata: Metadata = { title: `이용약관 | ${SITE_NAME}`, ...pageMeta({ title: "이용약관", path: "/terms", description: `${SITE_NAME} 서비스 내용, AI 활용·제휴 고지, 저작권과 권리 침해 신고 절차를 안내해요.` }) };

export default function TermsPage() {
  return (
    <SiteInfoPage title="이용약관" effectiveDate="2026년 11월 10일">
      <p>이 약관은 {SITE_NAME}(이하 &quot;서비스&quot;)를 이용하는 조건을 알려 드려요. 서비스를 이용하면 이 약관에 동의한 것으로 봐요.</p>
      <section>
        <h2>1. 서비스 내용</h2>
        <p>서비스는 지금 유행하는 음식 정보와 재료 목록·조리법을 보여 주고, 재료를 쿠팡에서 살 수 있도록 링크로 이어 줘요. 가입 없이 무료로 이용해요.</p>
      </section>
      <section>
        <h2>2. AI 활용 고지</h2>
        <p>음식 소개에는 AI가 정리한 안내가 포함돼요. 운영자가 확인한 글과 원문 근거를 자동 대조해 반영한 글이 있으며, 자동 반영 글은 개별 운영자 검수를 하지 않았다고 표시해요. 사진도 이용 조건과 음식 일치를 자동 대조해 적용할 수 있으며 상세 페이지에 출처·이용 조건·검수 여부를 표시해요. AI 생성 사진은 사용하지 않아요.</p>
      </section>
      <section>
        <h2>3. 정보의 정확성</h2>
        <p>순위와 검색량 추이는 공개된 데이터를 바탕으로 한 참고 정보예요. 실제 인기와 다를 수 있어요.</p>
        <p>참고 가격은 운영자가 적어 둔 시점의 값이에요. 실제 가격·재고·배송은 쿠팡에서 확인해 주세요.</p>
        <p>조리법은 참고용이에요. 알레르기, 재료의 상태, 불과 칼 사용 같은 조리 안전은 이용자가 직접 확인해 주세요.</p>
      </section>
      <section>
        <h2>4. 제휴 고지</h2>
        <p>이 사이트는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
        <p>링크로 구매해도 가격은 같아요. 주문·결제·배송·환불은 쿠팡과 구매자 사이의 일이고, 서비스는 판매자가 아니에요.</p>
      </section>
      <section>
        <h2>5. 저작권</h2>
        <p>서비스가 쓴 글과 화면 구성의 권리는 {SITE_NAME}에 있어요. 허락 없이 통째로 복사해 다른 곳에 올리면 안 돼요.</p>
        <p>소개한 원본 영상·사진의 권리는 각 원작자에게 있어요.</p>
        <p>공개 라이선스 사진과 변환본은 상세 페이지에 적힌 원본 라이선스를 따라 이용할 수 있어요. 위 서비스 글·화면의 이용 제한은 해당 사진의 라이선스가 허용하는 이용을 제한하지 않아요.</p>
      </section>
      <section>
        <h2>6. 권리 침해 신고와 임시 조치</h2>
        <p>내 저작권이나 명예 등 권리가 침해됐다고 생각하면 아래 메일로 알려 주세요. 48시간 안에 확인하고 답장드려요.</p>
        <p>확인하는 동안 해당 내용을 먼저 보이지 않게 가릴 수 있어요(임시 조치). 가린 날부터 30일 안에 삭제할지 다시 보이게 할지 정해서 신고한 분에게 알려 드려요.</p>
        <a href={`mailto:${OPERATOR_EMAIL}`}>{OPERATOR_EMAIL}</a>
      </section>
      <section>
        <h2>7. 서비스 변경과 중단</h2>
        <p>서비스는 내용을 고치거나, 점검·장애 때문에 잠시 멈출 수 있어요.</p>
      </section>
      <section>
        <h2>8. 책임의 한계</h2>
        <p>서비스는 무료로 제공하는 참고 정보예요. 서비스의 정보를 따라 하다 생긴 손해는, 운영자에게 고의나 큰 잘못이 있는 경우가 아니면 책임지지 않아요.</p>
      </section>
      <section>
        <h2>9. 약관이 바뀔 때</h2>
        <p>약관을 고치면 시행일 7일 전부터 이 페이지에 알려요.</p>
      </section>
      <section>
        <h2>10. 적용되는 법</h2>
        <p>이 약관은 대한민국 법을 따라요.</p>
      </section>
      <section>
        <h2>11. 문의</h2>
        <a href={`mailto:${OPERATOR_EMAIL}`}>{OPERATOR_EMAIL}</a>
      </section>
    </SiteInfoPage>
  );
}
