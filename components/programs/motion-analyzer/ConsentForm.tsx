'use client';

interface ConsentFormProps { onConsent: () => void; onCancel: () => void }

export default function ConsentForm({ onConsent, onCancel }: ConsentFormProps) {
  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 md:p-8 space-y-6">
      <h2 className="text-2xl font-bold text-center">영상 사용 안내</h2>
      <p className="text-gray-700">카메라를 사용하려면 브라우저의 카메라 권한이 필요해요. 동영상 파일을 업로드하는 방법도 선택할 수 있어요.</p>
      <ul className="bg-blue-50 p-5 rounded-xl space-y-2 text-sm text-blue-900 list-disc list-inside">
        <li>영상은 현재 브라우저에서 분석하며 이 프로그램은 영상을 서버로 업로드하지 않아요.</li>
        <li>실험 화면을 종료하거나 분석 화면으로 이동하면 카메라 연결을 종료해요.</li>
        <li>녹화된 동영상에 사람이 나오지 않도록 주의해 주세요.</li>
        <li>단색 공, 고정된 카메라, 대비되는 배경에서 측정이 비교적 쉬워요.</li>
      </ul>
      <div className="flex gap-3">
        <button className="flex-1 rounded-xl bg-gray-100 py-3 font-semibold" onClick={onCancel}>취소</button>
        <button className="flex-1 rounded-xl bg-blue-600 text-white py-3 font-semibold" onClick={onConsent}>확인하고 계속</button>
      </div>
    </div>
  );
}
