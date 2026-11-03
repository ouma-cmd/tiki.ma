<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            [
                'name' => 'Sara Mansouri',
                'email' => 'user@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'traveler',
                'phone' => '+212 661 00 11 22',
            ],
            [
                'name' => 'Youssef Benkirane',
                'email' => 'immo@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'host',
                'phone' => '+212 662 33 44 55',
            ],
            [
                'name' => 'Prestige Auto Maroc',
                'email' => 'auto@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'auto',
                'phone' => '+212 522 99 88 77',
            ],
            [
                'name' => 'Super Administrateur',
                'email' => 'admin@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'admin',
                'phone' => '+212 522 00 00 00',
            ],
        ];

        foreach ($users as $user) {
            User::updateOrCreate(['email' => $user['email']], $user);
        }
    }
}
