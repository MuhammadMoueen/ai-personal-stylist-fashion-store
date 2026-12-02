import SizeRecommendationHero from "../../components/ai-size-recommendation/SizeRecommendationHero.jsx";
import SizeRecommendationForm from "../../components/ai-size-recommendation/SizeRecommendationForm.jsx";
import SizeRecommendationHowItWorks from "../../components/ai-size-recommendation/SizeRecommendationHowItWorks.jsx";

function AISizeRecommendationPage() {
  return (
    <main className="min-w-0 flex-1 bg-[#fffaf6] text-[#21170f]">
      <SizeRecommendationHero formCard={<SizeRecommendationForm />} />
      <SizeRecommendationHowItWorks />
    </main>
  );
}

export default AISizeRecommendationPage;
