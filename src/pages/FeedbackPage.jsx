import { useEffect, useState } from "react";
import {
  AlertCircle,
  Annoyed,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Frown,
  Home,
  Laugh,
  MapPin,
  Meh,
  Search,
  Smile,
  Star,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import Brand from "../components/Brand";
import LoadingState from "../components/LoadingState";
import { submitFeedback } from "../services/feedbackService";
import { getLocationByCode } from "../services/locationService";
import {
  categoriesByZone,
  getRatingBand,
  validateDetails,
} from "../utils/feedback";

const initial = {
  rating: 0,
  categories: [],
  comment: "",
  otherDetail: "",
  customerName: "",
  email: "",
  phone: "",
  urgent: false,
};
const ratingLabels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
const ratingOptions = [
  { value: 1, label: "Poor", icon: Annoyed },
  { value: 2, label: "Fair", icon: Frown },
  { value: 3, label: "Good", icon: Meh },
  { value: 4, label: "Very good", icon: Smile },
  { value: 5, label: "Excellent", icon: Laugh },
];
export default function FeedbackPage() {
  const { code = "" } = useParams();
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState("");
  const [trackingReference, setTrackingReference] = useState("");
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const data = await getLocationByCode(code);
        if (live) setLocation(data);
      } catch (e) {
        if (live) setError(e.message);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [code]);
  useEffect(()=>{window.scrollTo(0,0)},[step]);
  const patch = (update) => setForm((current) => ({ ...current, ...update }));
  const next = () => {
    if (step === 1 && !form.rating)
      return setErrors({ rating: "Choose a rating to continue." });
    if (step === 2 && form.rating <= 3 && !form.categories.length)
      return setErrors({ categories: "Choose at least one category." });
    if (
      step === 2 &&
      form.categories.some((category) =>
        ["Other issue", "Other suggestion", "Something else"].includes(category),
      ) &&
      !form.otherDetail.trim()
    )
      return setErrors({
        categories: "Please tell us more about your other feedback.",
      });
    const found = step === 3 ? validateDetails(form) : {};
    setErrors(found);
    if (!Object.keys(found).length) setStep((s) => s + 1);
  };
  const send = async () => {

    setSubmitting(true);
    setError("");
    try {
      const ref = await submitFeedback(location, form);
      setReference(ref);
      setTrackingReference(ref);
      setStep(5);
    } catch (e) {
      setError(
        e.message || "We could not submit your feedback. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };
  if (loading)
    return (
      <main className="guest-page">
        <LoadingState />
      </main>
    );
  if (error && !location)
    return (
      <main className="guest-page">
        <section className="form-card state">
          <AlertCircle />
          <h1>Location unavailable</h1>
          <p>{error}</p>
          <small>Check the QR code or ask a team member for help.</small>
        </section>
      </main>
    );
  if (!location)
    return (
      <main className="guest-page">
        <section className="form-card state">
          <MapPin />
          <h1>Location not found</h1>
          <p>This QR code is inactive or invalid.</p>
        </section>
      </main>
    );
  const ratingBand = getRatingBand(form.rating);
  const zoneCategories = categoriesByZone[location.zone] || categoriesByZone.apartment;
  const cats = zoneCategories[ratingBand];
  const feedbackCopy = {
    negative: {
      eyebrow: "Help us put it right",
      heading: "What went wrong?",
      supporting: "Select every issue that affected your experience.",
      detailHeading: "Tell us what happened",
      detailPrompt: "Share any details that can help us resolve the issue.",
      placeholder: "What happened, and how could we make it right?",
    },
    moderate: {
      eyebrow: "Help us improve",
      heading: "What could be better?",
      supporting: "Select everything that could improve your experience.",
      detailHeading: "How can we improve?",
      detailPrompt: "Tell us what would have made your experience better.",
      placeholder: "What should we improve for your next visit?",
    },
    positive: {
      eyebrow: "Tell us more",
      heading: "What stood out?",
      supporting: "Select anything you enjoyed, or continue without selecting.",
      detailHeading: "What did you enjoy most?",
      detailPrompt: "Share what made your experience memorable.",
      placeholder: "Tell us what made your experience special.",
    },
  }[ratingBand];
  return (
    <main className="guest-page">
      <header className="guest-header">
        <Brand />
        <button className="track-link" onClick={()=>navigate("/track")}><Search size={15}/> Track feedback</button>
      </header>
      <section className="form-card">
        {step < 5 && (
          <>
            <div className="guest-spotlight">
              <div>
                <p className="eyebrow">You are reviewing</p>
                <h2>{location.name}</h2>
              </div>
              <span><MapPin size={13} /> {location.code}</span>
            </div>
            <div className="progress" aria-label={`Step ${step} of 4`}>
              {[1, 2, 3, 4].map((n) => (
                <span key={n} className={n <= step ? "active" : ""} />
              ))}
            </div>
            <div className="step-count">
              <span>Step {step} of 4</span>
              <span>{Math.round((step / 4) * 100)}% complete</span>
            </div>
          </>
        )}
        {step === 1 && (
          <div className="step premium-step">
            <p className="eyebrow">A quick check-in</p>
            <h1>How was your experience?</h1>
            <p>
              Your honest feedback helps us make every stay and visit truly
              exceptional.
            </p>
            <div className="rating-panel modern-rating" aria-label="Rating">
              <div className="rating-scale-labels" aria-hidden="true">
                <span>Needs improvement</span>
                <span>Excellent</span>
              </div>
              <div className="rating-choices">
                {ratingOptions.map(({ value: n, label, icon: RatingIcon }) => (
                  <button
                    aria-label={`${n} stars - ${label}`}
                    aria-pressed={form.rating === n}
                    className={form.rating === n ? "selected" : ""}
                    key={n}
                    type="button"
                    onClick={() => {
                      patch({
                        rating: n,
                        categories: n === form.rating ? form.categories : [],
                        otherDetail: n === form.rating ? form.otherDetail : "",
                        urgent: n <= 2 ? form.urgent : false,
                      });
                      setErrors({});
                    }}
                  >
                    <span className="rating-icon"><RatingIcon /></span>
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
              <div className={`rating-confirmation ${form.rating ? "visible" : ""}`}>
                {form.rating
                  ? `${ratingLabels[form.rating]} — thank you for sharing.`
                  : "Choose the response that feels right."}
              </div>
            </div>
            {errors.rating && <p className="field-error">{errors.rating}</p>}
          </div>
        )}
        {step === 2 && (
          <div className="step premium-step">
            <p className="eyebrow">{feedbackCopy.eyebrow}</p>
            <h1>{feedbackCopy.heading}</h1>
            <p>{feedbackCopy.supporting}</p>
            <div className="chips">
              {cats.map((cat) => {
                const on = form.categories.includes(cat);
                return (
                  <button
                    className={on ? "selected" : ""}
                    key={cat}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setErrors({});
                      patch({
                        categories: on
                          ? form.categories.filter((x) => x !== cat)
                          : [...form.categories, cat],
                        otherDetail: cat === cats.at(-1) && on ? "" : form.otherDetail,
                      });
                    }}
                  >
                    <span className="chip-check" aria-hidden="true">
                      {on && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
            {form.categories.includes(cats.at(-1)) && (
              <label>
                Please tell us more <span>required</span>
                <textarea
                  value={form.otherDetail}
                  onChange={(e) => patch({ otherDetail: e.target.value })}
                  placeholder="Tell us what you mean by other feedback…"
                />
              </label>
            )}
            {errors.categories && (
              <p className="field-error">{errors.categories}</p>
            )}
          </div>
        )}
        {step === 3 && (
          <div className="step premium-step">
            <p className="eyebrow">The details</p>
            <h1>{feedbackCopy.detailHeading}</h1>
            <p>{feedbackCopy.detailPrompt}</p>
            <div className="comment-rating" aria-label={`Your rating: ${form.rating} out of 5`}>
              <span>
                <small>Your rating</small>
                <strong>{ratingLabels[form.rating]}</strong>
              </span>
              <div aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={n <= form.rating ? "filled" : ""} />
                ))}
              </div>
            </div>
            <label>
              Comment <span>{form.rating <= 3 ? "required" : "optional"}</span>
              <textarea
                value={form.comment}
                maxLength="1000"
                required={form.rating <= 3}
                aria-invalid={Boolean(errors.comment)}
                onChange={(e) => {
                  patch({ comment: e.target.value });
                  if (errors.comment) setErrors((current) => ({ ...current, comment: "" }));
                }}
                placeholder={feedbackCopy.placeholder}
              />
              <small className="char-count">{form.comment.length}/1000</small>
              {errors.comment && (
                <small className="field-error">{errors.comment}</small>
              )}
            </label>
            <div className="field-row">
              <label>
                Name <span>optional</span>
                <input
                  value={form.customerName}
                  onChange={(e) => patch({ customerName: e.target.value })}
                  placeholder="Your name"
                />
                {errors.customerName && (
                  <small className="field-error">{errors.customerName}</small>
                )}
              </label>
              <label>
                Email <span>optional</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => patch({ email: e.target.value })}
                  placeholder="you@example.com"
                />
                {errors.email && (
                  <small className="field-error">{errors.email}</small>
                )}
              </label>
            </div>
            <label>
              Phone <span>optional</span>
              <input
                inputMode="tel"
                value={form.phone}
                onChange={(e) => patch({ phone: e.target.value })}
                placeholder="Contact number"
              />
              {errors.phone && (
                <small className="field-error">{errors.phone}</small>
              )}
            </label>
            {form.rating <= 2 && (
              <label className="urgent">
                <span>
                  <strong>Needs urgent attention</strong>
                  <small>Alert our management team promptly</small>
                </span>
                <input
                  type="checkbox"
                  checked={form.urgent}
                  onChange={(e) => patch({ urgent: e.target.checked })}
                />
              </label>
            )}
          </div>
        )}
        {step === 4 && (
          <div className="step premium-step">
            <p className="eyebrow">One last look</p>
            <h1>Ready to send?</h1>
            <div className="review review-premium">
              <span>
                Location <b>{location.name}</b>
              </span>
              <span>
                Rating <b>{"★".repeat(form.rating)}</b>
              </span>
              <span>
                Categories <b>{form.categories.join(", ") || "General"}</b>
              </span>
              {form.otherDetail && (
                <span>
                  Other details <b>{form.otherDetail}</b>
                </span>
              )}
              {form.comment && (
                <span>
                  Comment <b>{form.comment}</b>
                </span>
              )}
            </div>
            {error && <p className="field-error">{error}</p>}
          </div>
        )}
        {step === 5 && (
          <div className="thanks">
            <span className="success">
              <Check />
            </span>
            <p className="eyebrow">Feedback received</p>
            <h1>Thank you.</h1>
            <p>Your feedback has been shared with our team.</p>
            {reference && (
              <div className="reference reference-with-copy">
                <span>
                  <small>Tracking number</small>
                  <strong>{reference}</strong>
                </span>
                <button
                  type="button"
                  aria-label="Copy tracking number"
                  onClick={async () => {
                    try {await navigator.clipboard.writeText(reference)}catch{window.prompt("Copy your feedback reference",reference);return}
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  }}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            )}
            <div className="review">
              <span>
                Location <b>{location.name}</b>
              </span>
              <span>
                Rating <b>{"★".repeat(form.rating)}</b>
              </span>
              <span>
                Categories <b>{form.categories.join(", ") || "General"}</b>
              </span>
              {form.otherDetail && (
                <span>
                  Other details <b>{form.otherDetail}</b>
                </span>
              )}
            </div>
            {reference && (
              <form
                className="receipt-tracking"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (trackingReference.trim())
                    navigate(`/track/${trackingReference.trim().toUpperCase()}`);
                }}
              >
                <label htmlFor="receipt-tracking-id">Track feedback progress</label>
                <p>Enter your tracking number to see its current status.</p>
                <div>
                  <input
                    id="receipt-tracking-id"
                    value={trackingReference}
                    onChange={(event) => setTrackingReference(event.target.value.toUpperCase())}
                    placeholder="FB-A6C912BF8043D712"
                    autoComplete="off"
                    spellCheck="false"
                  />
                  <button className="primary" type="submit" disabled={!trackingReference.trim()}>
                    <Search size={17} /> Search progress
                  </button>
                </div>
              </form>
            )}
            <button
              className="primary thanks-home"
              onClick={() => {
                setForm(initial);
                setStep(1);
                setReference("");
                setTrackingReference("");
                setCopied(false);
                navigate(`/f/${location.code}`);
              }}
            >
              <Home size={17} /> Home
            </button>
          </div>
        )}
        {step < 5 && (
          <footer>
            {step > 1 ? (
              <button className="back" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft size={17} /> Back
              </button>
            ) : (
              <span />
            )}
            <button
              className="primary"
              disabled={submitting}
              onClick={step === 4 ? send : next}
            >
              {submitting
                ? "Sending…"
                : step === 4
                  ? "Submit feedback"
                  : "Continue"}{" "}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </footer>
        )}
      </section>
      <p className="privacy">Your feedback is private and securely handled.</p>
    </main>
  );
}
