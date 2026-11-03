<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class DriverUsersSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $drivers = [
            [
                'name' => 'Hamid B.',
                'email' => 'hamid@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'driver',
                'phone' => '+212 6 61 23 45 67',
            ],
            [
                'name' => 'Rachid T.',
                'email' => 'rachid@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'driver',
                'phone' => '+212 6 62 34 56 78',
            ],
            [
                'name' => 'Amine K.',
                'email' => 'amine@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'driver',
                'phone' => '+212 6 63 45 67 89',
            ],
            [
                'name' => 'Karim E.',
                'email' => 'karim@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'driver',
                'phone' => '+212 6 64 56 78 90',
            ],
        ];

        foreach ($drivers as $d) {
            $user = User::where('email', $d['email'])->first();
            if ($user) {
                $user->name = $d['name'];
                $user->password = $d['password'];
                $user->role = $d['role'];
                $user->phone = $d['phone'];
                $user->save();
            } else {
                User::create($d);
            }
        }

        echo "Driver users created / updated successfully!\n";
    }
}
