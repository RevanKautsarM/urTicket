<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class EventRequest extends FormRequest
{
    public function authorize(): bool
    {
        $poster = $this->file('poster');
        \Illuminate\Support\Facades\Log::info('EventRequest validation:', [
            'all' => $this->all(),
            'method' => $this->method(),
            'poster_present' => $this->hasFile('poster'),
            'poster_valid' => $poster ? $poster->isValid() : false,
            'poster_error' => $poster ? $poster->getError() : null,
            'poster_size' => $poster ? $poster->getSize() : null,
        ]);
        return true; 
    }

    protected function prepareForValidation()
    {
        if ($this->has('tiers') && is_string($this->tiers)) {
            $this->merge([
                'tiers' => json_decode($this->tiers, true)
            ]);
        }
    }

    public function rules(): array
    {
        $rules = [
            'title'       => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'description' => 'required|string',
            'date'        => 'required|date',
            'location'        => 'required|string|max:255',
            'google_maps_url' => [
                'nullable',
                'string',
                'max:500',
                'regex:/^https:\/\/(maps\.app\.goo\.gl\/.+|(www\.)?google\.com\/maps.*|maps\.google\.com\/.*)/i',
            ],
            'latitude'        => 'nullable|numeric|between:-90,90',
            'longitude'   => 'nullable|numeric|between:-180,180',
            'price'       => 'nullable|integer|min:0',
            'quota'       => 'nullable|integer|min:0',
            'status'      => 'required|in:draft,published,completed,cancelled',
            'has_seat_selection' => 'nullable',
            'tiers'           => 'nullable|array',
            'tiers.*.name'    => 'required|string|max:255',
            'tiers.*.price'   => 'required|numeric|min:1',
            'tiers.*.quota'   => 'required|integer|min:1',
        ];

        // Poster wajib di-upload saat create (POST), tapi opsional saat update (PUT/PATCH)
        if ($this->isMethod('POST')) {
            $rules['poster'] = 'required|image|mimes:jpeg,png,jpg,webp|max:2048';
        } else {
            $rules['poster'] = 'nullable|image|mimes:jpeg,png,jpg,webp|max:2048';
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'poster.required' => 'Poster event wajib diunggah.',
            'poster.image'    => 'File poster harus berupa gambar.',
            'poster.max'      => 'Ukuran poster maksimal 2MB.',
            'tiers.*.price.required' => 'Harga tier tiket tidak boleh kosong.',
            'tiers.*.price.numeric'  => 'Harga tier tiket harus berupa angka.',
            'tiers.*.price.min'      => 'Harga tier tiket minimal Rp 1 (tidak boleh gratis atau minus).',
            'tiers.*.quota.required' => 'Kuota tier tiket tidak boleh kosong.',
            'tiers.*.quota.integer'  => 'Kuota tier tiket harus berupa angka bulat.',
            'tiers.*.quota.min'      => 'Kuota tier tiket minimal 1.',
            // Pesan default Laravel akan dipakai untuk rules lainnya
        ];
    }

    protected function failedValidation(\Illuminate\Contracts\Validation\Validator $validator)
    {
        \Illuminate\Support\Facades\Log::error('EventRequest validation failed:', $validator->errors()->toArray());
        parent::failedValidation($validator);
    }
}
