<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;

class OrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_id'       => 'required|exists:events,id',
            'ticket_tier_id' => 'nullable|integer|exists:ticket_tiers,id',
            'quantity'       => 'required|integer|min:1|max:2',
            'seat_ids'       => 'nullable|array',
            'seat_ids.*'     => 'integer|exists:event_seats,id',
        ];
    }

    public function messages(): array
    {
        return [
            'quantity.max' => 'Anda hanya dapat membeli maksimal 2 tiket dalam satu pesanan.',
            'quantity.min' => 'Anda harus membeli setidaknya 1 tiket.',
        ];
    }
}
