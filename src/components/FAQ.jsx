"use client";

import { ChevronDown, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/components/landing/LanguageContext";
import { BRAND_NAME } from "@/config/brand.config";

// Keep the FAQ copy in one place so the homepage, FAQ page, and JSON-LD stay in sync.
const faqs = [
  {
    question: `How does ${BRAND_NAME} work?`,
    answer:
      "Log in on the website, find a print shop near you, and upload your documents. Choose your print options, pay online using an available payment method, and collect your prints from the shop using your pickup code. Your files are automatically removed after collection or within seven days if the order is not collected."
  },
  {
    question: "Where can I print documents near me?",
    answer:
      "Our sample print shops are in Bengaluru; available shops depend on your location. Enter your area or college name to see listed shops near you. More shops and locations can be added over time."
  },
  {
    question: "What printing options can I choose from?",
    answer:
      "Choose black and white or colour, paper size, single or double sided, number of copies, page range, and optional binding or lamination where offered. Orientation currently follows your uploaded document. Available options and prices may vary by shop."
  },
  {
    question: "What file formats can I upload?",
    answer:
      "You can upload PDF, Word (DOC/DOCX), PowerPoint (PPT/PPTX), and image files (JPG, JPEG, PNG, and WebP). For the most consistent layout, we recommend uploading a PDF."
  },
  {
    question: "What paper sizes are supported?",
    answer:
      "A4 and A3 are supported in the current ordering flow. Check the selected shop's available options and prices before placing your order."
  },
  {
    question: "How do I upload my documents?",
    answer:
      "On the homepage, choose or drop one or more files in the upload area. You can preview supported PDFs and images before ordering. PDF page counts are detected exactly; page counts for other formats are estimated."
  },
  {
    question: "Can I print from my laptop or PC?",
    answer:
      "Yes. Open the website in a modern browser on your laptop, PC, or phone, sign in, and place your order the same way."
  },
  {
    question: "Can I print from my mobile phone?",
    answer:
      "Yes. The website works on mobile, and you can choose files available on your phone using its file picker."
  },
  {
    question: "How do I collect my order?",
    answer:
      "After successful payment, you will see a six-digit pickup code. Show it to the shop when collecting your prints; the shop verifies the code before marking the order collected. Delivery is not currently available."
  },
  {
    question: "How is the price calculated?",
    answer:
      "The price depends on the page range, number of copies, colour or black and white, paper size, sides, and any finishing options. You can review the full price breakdown before paying."
  },
  {
    question: "Can I cancel or change my order?",
    answer:
      "Self-service cancellation and order changes are not currently available. If you need help or there is a problem with your prints, contact support as soon as possible."
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "Payments are handled by Razorpay Checkout. Available options can include UPI, debit and credit cards, and net banking, depending on your location and payment provider."
  },
  {
    question: "Are my documents stored and handled securely?",
    answer:
      "Your files are kept in private storage and are not publicly accessible. They are automatically removed after collection or within seven days if the order is not collected."
  },
  {
    question: "What if my print quality is not good?",
    answer:
      "Contact support with your order details and a photo of the issue, if possible. We will review the problem and help with the next steps."
  },
  {
    question: "How can I contact support?",
    answer:
      "Email us at jgraju27@gmail.com or call 9786061844. You can also use the contact support button below."
  }
];

const faqStructuredData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: {
      "@type": "Answer",
      text: answer
    }
  }))
};

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section id="faq" className="bg-white px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="faq-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqStructuredData).replace(/</g, "\\u003c")
        }}
      />
      <div className="mx-auto max-w-[900px]">
        <h2 id="faq-title" className="mb-8 font-display text-3xl font-bold tracking-[-0.04em] text-brand-navy sm:mb-10 sm:text-4xl">
          {tamil ? "அடிக்கடி கேட்கப்படும் கேள்விகள்" : "FAQs"}
        </h2>

        <div className="divide-y divide-[#e7e7ed] border-y border-[#e7e7ed]">
          {faqs.map(({ question, answer }, index) => {
            const isOpen = openIndex === index;
            const questionId = `faq-question-${index}`;
            const answerId = `faq-answer-${index}`;

            return (
              <article key={question}>
                <h3 className="m-0">
                  <button
                    id={questionId}
                    type="button"
                    className="flex w-full items-center justify-between gap-5 py-5 text-left text-base font-bold leading-6 text-brand-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue sm:py-6 sm:text-lg"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                  >
                    <span>{question}</span>
                    <ChevronDown
                      size={20}
                      aria-hidden="true"
                      className={`shrink-0 text-brand-violet transition-transform duration-300 motion-reduce:transition-none ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </h3>
                <div
                  id={answerId}
                  role="region"
                  aria-labelledby={questionId}
                  aria-hidden={!isOpen}
                  className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <p className="m-0 pb-5 pr-8 text-sm leading-7 text-slate-600 sm:pb-6 sm:text-base">
                      {answer}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-9 flex flex-col items-start justify-between gap-4 rounded-[24px] bg-brand-ice p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="m-0 font-bold text-brand-navy">{tamil ? "இன்னும் கேள்விகள் உள்ளனவா?" : "Still have questions?"}</p>
            <p className="mb-0 mt-1 text-sm text-slate-600">{tamil ? "உதவிக்கு ஆதரவு குழுவைத் தொடர்புகொள்ளுங்கள்." : "Contact support and we’ll be happy to help."}</p>
          </div>
          <a
            href="/contact"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-coral px-5 py-3 text-sm font-bold text-brand-navy transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
          >
            <MessageCircle size={16} aria-hidden="true" />
            {tamil ? "ஆதரவைத் தொடர்புகொள்" : "Contact support"}
          </a>
        </div>
      </div>
    </section>
  );
}
