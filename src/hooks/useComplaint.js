import { useMutation } from '@tanstack/react-query';
import { complaintService } from '@/services';

export function useCreateComplaint() {
  return useMutation({
    mutationFn: ({ category, description }) => complaintService.create({ category, description }),
  });
}

export function useCreateGuestComplaint() {
  return useMutation({
    mutationFn: ({ phone, category, description }) => complaintService.createGuest({ phone, category, description }),
  });
}
