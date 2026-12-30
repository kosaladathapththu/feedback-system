import {api} from "./api"
export const submitFeedback=(location,values)=>api("submit",{...values,code:location.code})
export const getFeedback=()=>api("feedback")
export const updateFeedback=(id,changes)=>api("update",{id,...changes})
export function getFeedbackStatus(value){
 const ref=value.trim().toUpperCase().replaceAll(" ","")
 return api("track",{reference:ref.startsWith("FB-")?ref:"FB-"+ref})
}
export function createAutoReplyDraft({ feedback, status, comment }) {
  const reference = feedback?.feedbackId || "N/A";
  const locationName = feedback?.locationName || "the property";
  const categoryText = feedback?.categories?.length
    ? feedback.categories.join(", ")
    : "General feedback";
  const statusText =
    status === "in_progress"
      ? "in progress"
      : status === "resolved"
        ? "resolved"
        : "received";

  const subject = `Feedback ${statusText} - ${reference}`;
  const body = [
    "An update from Supun Arcade Guest Care.",
    "",
    `Feedback reference: ${reference}`,
    `Location: ${locationName}`,
    `Category: ${categoryText}`,
    `Current status: ${statusText}`,
    comment ? `Update note: ${comment}` : "",
    "",
    "Thank you for sharing your feedback. Our team is reviewing this and will continue follow-up as needed.",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    to: feedback?.email?.trim() || "",
    from: "feedback@supungroup.lk",
    subject,
    body,
  };
}

export function openAutoReplyDraft({ feedback, status, comment }) {
  if (typeof window === "undefined") return null;
  const draft = createAutoReplyDraft({ feedback, status, comment });
  const mailtoLink = `mailto:${encodeURIComponent(draft.to)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  window.location.href = mailtoLink;
  return draft;
}
