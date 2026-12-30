/** What a deployment without a store can't do, said before somebody tries it. */
export const NoStore = () => (
  <p role="alert" className="border-b border-line bg-ask-soft px-4 py-3 text-center font-semibold text-ask sm:px-6">
    This deployment has no store yet. The seat map works, but nobody can hold seats. Add Upstash Redis to the project, and deploy again.
  </p>
);
