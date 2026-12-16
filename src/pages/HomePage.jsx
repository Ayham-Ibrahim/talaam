import { PageContainer } from '@/components/layout/PageContainer';
import { Seo } from '@/components/seo/Seo';
import { Hero } from '@/components/home/Hero';
import { EcosystemSection } from '@/motion/ambient/AmbientEnvironment';
import {
  EducationTypes,
  FeaturedTeachers,
  CurriculaExploreSection,
  StatsBand,
  WhyChooseUs,
  HowItWorks,
  Testimonials,
  CTASection,
} from '@/components/home/sections';

export function HomePage() {
  return (
    <PageContainer>
      <Seo
        title="TAALAM | منصة تعليمية تربطك بمعلمين ومراكز تدريب معتمدة"
        description="منصة TAALAM تربطك بمعلمين ومراكز تدريب معتمدة لجميع مراحل التعليم المدرسي والجامعي والدورات التدريبية، مع تقارير أداء دورية وتقييمات موثوقة من الطلاب."
        path="/"
        pageKey="home"
      />
      <EcosystemSection id="hero">
        <Hero />
        <EducationTypes />
      </EcosystemSection>
      
      <EcosystemSection id="teachers">
        <FeaturedTeachers />
        <CurriculaExploreSection />
        <StatsBand />
      </EcosystemSection>
      
      <EcosystemSection id="content">
        <WhyChooseUs />
        <HowItWorks />
        <Testimonials />
        <CTASection />
      </EcosystemSection>
    </PageContainer>
  );
}
