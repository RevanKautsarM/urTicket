<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class EventRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Hanya admin yang bisa membuat/mengedit event, tapi otorisasi sudah dihandle oleh middleware 'role:admin'.
        // Kita return true di sini agar lolos ke validasi rules.
        return true; 
    }

    public function rules(): array
    {
        $rules = [
            'title'       => 'required|string|max:255',
            'category_id' => 'required|exists:categories,id',
            'description' => 'required|string',
            'date'        => 'required|date',
            'location'    => 'required|string|max:255',
            'price'       => 'required|integer|min:0',
            'quota'       => 'required|integer|min:1',
            'status'      => 'required|in:draft,published,completed,cancelled',
            'has_seat_selection' => 'boolean',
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
            // Pesan default Laravel akan dipakai untuk rules lainnya
        ];
    }
}
