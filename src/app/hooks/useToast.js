import { useAppFeedback } from '../feedback/AppFeedback.jsx';

export default function useToast() {
  return useAppFeedback();
}
