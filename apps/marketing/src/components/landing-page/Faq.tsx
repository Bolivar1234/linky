'use client';

import { buildFaqSchema, serializeJsonLd } from '@trylinky/seo';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@trylinky/ui';

const landingPageQuestions = [
  {
    question: 'What is abtme.nyc?',
    answer:
      "abtme.nyc (say it \"about me\") is a link-in-bio and one-page website for New Yorkers. You get one link, like abtme.nyc/yourname, for your Instagram, TikTok or YouTube bio. It opens a page you build from blocks: your portfolio, your links, a map to your shop, and live content such as what you're playing on Spotify and your latest Instagram and TikTok posts.",
  },
  {
    question: 'Why a .nyc link instead of a generic one?',
    answer:
      "A generic link-in-bio page carries someone else's name in the address and on the page. A .nyc address tells people you're from here before they even tap, which builds local trust for creators, artists, stylists, bakeries, freelancers and small businesses. Your page reads like your own storefront, not an ad for a tech company.",
  },
  {
    question: 'I don\'t have a website. Is this enough?',
    answer:
      "For a lot of New Yorkers, yes. Think of it like your old MySpace profile, grown up: stack blocks for your work, your socials, your music, your hours and your location, then pick a theme. It's one page that does the job of a simple website, and you can change it from your phone in seconds.",
  },
  {
    question: 'Is it free?',
    answer:
      'Yes. Every account starts with 14 days of Premium, no card needed. After that your page stays live on the Free plan with one page and up to five blocks. Premium adds unlimited pages and blocks, analytics, private pages, a verified badge and custom domains.',
  },
  {
    question: 'Can I use my own .nyc domain?',
    answer:
      'Yes. Premium and Team plans can connect your own domain, like yourname.nyc, so your page lives at your own address with no abtme.nyc in the link. Email hello@abtme.nyc with your page and domain and we will connect it for you.',
  },
];

const pricingQuestions = [
  {
    question: 'What is abtme.nyc?',
    answer:
      'abtme.nyc is an open-source link-in-bio builder. You get one link, like abtme.nyc/yourname, for your Instagram, TikTok or YouTube bio. It opens a page built from blocks: links, plus live content such as what you are playing on Spotify and your latest Instagram and TikTok posts. It is free to start, and Premium ($4 per month) adds custom domains, analytics and unlimited blocks.',
  },
  {
    question: 'Do you offer yearly pricing?',
    answer:
      'For teams that require a more tailored solution, we are happy to offer a more custom billing solution. Please reach out to us to discuss your needs.',
  },
  {
    question: 'I am an agency, can I use abtme.nyc for my clients?',
    answer:
      "Yes, you can use abtme.nyc for your clients. You would be best suited for the team plan where you can invite your teammates to manage your clients' pages. We also offer the ability to create separate team spaces for each of your clients, where you can manage their pages. Please reach out to us to discuss your needs.",
  },
  {
    question: 'What methods of payment do you support?',
    answer:
      'We use Stripe as our payment processor. They support all major credit cards, as well as a number of other country specific payment methods.',
  },
];

const questionSets: Record<string, typeof landingPageQuestions> = {
  'landing-page': landingPageQuestions,
  pricing: pricingQuestions,
};

export function FrequentlyAskedQuestions({
  questionSet,
}: {
  questionSet: 'landing-page' | 'pricing';
}) {
  const questions = questionSets[questionSet];

  return (
    <>
      <Accordion type="single" collapsible className="w-full">
        {questions.map((question) => {
          return (
            <AccordionItem key={question.question} value={question.question}>
              <AccordionTrigger className="text-lg font-medium">
                {question.question}
              </AccordionTrigger>
              <AccordionContent forceMount className="text-lg text-black/60">
                {question.answer}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildFaqSchema(questions)),
        }}
      />
    </>
  );
}
