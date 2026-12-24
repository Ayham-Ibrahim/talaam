import { PageContainer } from "@/components/layout/PageContainer";
import { Seo } from "@/components/seo/Seo";
import { Hero } from "@/components/home/Hero";
import { EcosystemSection } from "@/motion/ambient/AmbientEnvironment";
import { SeasonalDivider } from "@/components/common/SeasonalDivider";
import {
  EducationTypes,
  FeaturedTeachers,
  StatsBand,
  WhyChooseUs,
  Testimonials,
  CTASection,
} from "@/components/home/sections";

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
        <SeasonalDivider index={0} />
        <EducationTypes />
      </EcosystemSection>

      <SeasonalDivider index={1} />

      <EcosystemSection id="teachers">
        <FeaturedTeachers />
        <SeasonalDivider index={2} />
        <StatsBand />
      </EcosystemSection>

      <SeasonalDivider index={3} />

      <EcosystemSection id="content">
        <WhyChooseUs />
        <SeasonalDivider index={0} />
        <Testimonials />
        <SeasonalDivider index={1} />
        <CTASection />
      </EcosystemSection>
    </PageContainer>
  );
}
