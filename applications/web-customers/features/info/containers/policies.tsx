import { CANCELLATION, PRIVACY, TERMS } from "../content/policies";
import { PolicyView } from "../views/policy-view";

export const Terms = () => <PolicyView {...TERMS} />;
export const PrivacyPolicy = () => <PolicyView {...PRIVACY} />;
export const CancellationPolicy = () => <PolicyView {...CANCELLATION} />;
