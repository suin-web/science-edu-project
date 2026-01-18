'use client';

import Header from '@/components/Header';
import Link from 'next/link'; // 이동을 위해 Link 추가

export default function StudentDashboard() {
  const notices = [
    { tag: 'N', title: '신규 프로그램 출시', content: '통합과학1 3-3 단원의 효소 시뮬레이터가 2/20(금) 신규 공개될 예정입니다.' },
    { tag: 'N', title: '1/7 서버 중단 안내', content: '보안 점검 상의 문제로 1/7(수) 21:00~23:00 약 2시간 동안 서버가 중단될 예정입니다.' },
    { title: '신규 프로그램 출시', content: '통합과학1 3-1 단원의 지형 형성 시뮬레이터가 1/7(수) 신규 공개될 예정입니다.' },
  ];

  // 각 콘텐츠가 이동할 경로 설정
  const contentItems = [
    { name: '학습 프로그램', img: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d', path: '/dashboard/student/programs' },
    { name: '나의 학습 현황', img: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31', path: '/dashboard/learning-data' },
    { name: '우리 반의 학습 공간', img: 'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45', path: '/dashboard/student/class-space' }
  ];

  return (
    <div className="min-h-screen bg-white font-sans">
      <Header />
      
      {/* 1. 주요 콘텐츠 */}
      <section 
        style={{ backgroundColor: '#111827' }} 
        className="pt-40 pb-32 px-6 flex justify-center w-full"
      >
        <div className="max-w-6xl w-full">
          <h2 className="text-center text-3xl font-bold mb-20 text-white tracking-tight">주요 콘텐츠</h2>
          
          <div className="flex flex-row justify-center items-stretch gap-10 w-full">
            {contentItems.map((item) => (
              /* Link로 감싸서 클릭 가능하게 수정 */
              <Link 
                key={item.name} 
                href={item.path}
                className="flex-1 max-w-[320px] group relative overflow-hidden rounded-[30px] transition-all hover:scale-[1.03] active:scale-95 shadow-2xl border border-white/10"
              >
                {/* 버튼 배경 이미지 */}
                <div className="absolute inset-0 z-0">
                  <img src={item.img} alt={item.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-60" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                </div>

                {/* 콘텐츠 내용 */}
                <div className="relative z-10 h-[380px] p-8 flex flex-col justify-end text-left">
                  <span className="text-white text-2xl font-bold leading-tight drop-shadow-lg">
                    {item.name}
                  </span>
                  <div className="w-10 h-1 bg-sci-blue mt-4 transition-all group-hover:w-full" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 2. 공지사항 섹션 (기존 코드 유지) */}
      <section className="bg-white py-24 px-6 flex justify-center w-full">
        <div className="max-w-6xl w-full">
          <h2 className="text-center text-3xl font-bold mb-16 text-black tracking-tight">공지사항</h2>
          <div className="overflow-x-auto no-scrollbar pb-10 px-4">
            <div className="flex flex-row gap-8 min-w-max">
              {notices.map((notice, idx) => (
                <div key={idx} className="w-[340px] h-[340px] border border-gray-100 rounded-[40px] p-10 bg-white flex flex-col shrink-0 shadow-sm hover:shadow-xl transition-all">
                  <div className="flex items-start gap-3 mb-6">
                    {notice.tag && <span className="bg-[#D35400] text-white text-[10px] font-bold w-6 h-6 flex items-center justify-center rounded shrink-0">N</span>}
                    <h3 className="text-xl font-bold leading-tight">{notice.title}</h3>
                  </div>
                  <p className="text-gray-500 text-lg leading-relaxed break-keep">{notice.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}