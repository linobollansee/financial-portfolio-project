<?php
namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

class PortfolioController extends AbstractController
{
    #[Route('/api/portfolio', name: 'api_portfolio', methods: ['GET'])]
    public function index(): JsonResponse
    {
        // Enriched Mock financial data
        $data = [
            'balance' => 125000.50,
            'buyingPower' => 18400.00,
            'currency' => 'EUR',
            'assets' => [
                ['symbol' => 'NXG', 'name' => 'NexusGen Corp.', 'value' => 25000, 'performance' => '+5.2%', 'shares' => 120, 'price' => 208.33],
                ['symbol' => 'SYNT', 'name' => 'Synthetix Dynamics', 'value' => 45000, 'performance' => '+3.1%', 'shares' => 450, 'price' => 100.00],
                ['symbol' => 'VOLT', 'name' => 'Voltari Motors', 'value' => 15000, 'performance' => '-1.5%', 'shares' => 300, 'price' => 50.00],
                ['symbol' => 'IDX-GLB', 'name' => 'Global Equity Index', 'value' => 30000.50, 'performance' => '+8.4%', 'shares' => 60, 'price' => 500.00],
                ['symbol' => 'QBIT', 'name' => 'Quantum Bit Technologies', 'value' => 10000, 'performance' => '+12.4%', 'shares' => 1000, 'price' => 10.00],
            ],
            'chartData' => [
                ['month' => 'Jan', 'value' => 100000, 'profit' => 0],
                ['month' => 'Feb', 'value' => 105000, 'profit' => 5000],
                ['month' => 'Mar', 'value' => 102000, 'profit' => 2000],
                ['month' => 'Apr', 'value' => 110000, 'profit' => 10000],
                ['month' => 'May', 'value' => 115000, 'profit' => 15000],
                ['month' => 'Jun', 'value' => 112000, 'profit' => 12000],
                ['month' => 'Jul', 'value' => 120000, 'profit' => 20000],
                ['month' => 'Aug', 'value' => 125000.50, 'profit' => 25000.50],
            ],
            'recentTransactions' => [
                ['id' => 'tx-1', 'date' => '2026-05-24', 'type' => 'BUY', 'symbol' => 'QBIT', 'amount' => 5000, 'status' => 'Completed'],
                ['id' => 'tx-2', 'date' => '2026-05-15', 'type' => 'DIVIDEND', 'symbol' => 'IDX-GLB', 'amount' => 250.50, 'status' => 'Completed'],
                ['id' => 'tx-3', 'date' => '2026-05-02', 'type' => 'SELL', 'symbol' => 'VOLT', 'amount' => 2000, 'status' => 'Completed'],
                ['id' => 'tx-4', 'date' => '2026-04-28', 'type' => 'DEPOSIT', 'symbol' => 'BANK', 'amount' => 10000, 'status' => 'Completed'],
            ]
        ];

        return $this->json($data);
    }

    #[Route('/api/trade', name: 'api_trade', methods: ['POST', 'OPTIONS'])]
    public function trade(Request $request): JsonResponse
    {
        // Handle a mock trade execution.
        try {
            $payload = json_decode($request->getContent(), true);
            
            if (!isset($payload['symbol']) || !isset($payload['action']) || !isset($payload['amount'])) {
                return $this->json(['error' => 'Invalid payload'], 400);
            }

            return $this->json([
                'status' => 'success',
                'message' => sprintf('Successfully %s %s worth of %s', 
                    $payload['action'] === 'BUY' ? 'bought' : 'sold', 
                    $payload['amount'], 
                    $payload['symbol']
                ),
                'receipt' => [
                    'id' => uniqid('tx-'),
                    'date' => date('Y-m-d H:i:s'),
                    'symbol' => $payload['symbol'],
                    'action' => $payload['action'],
                    'amount' => $payload['amount']
                ]
            ]);
            
        } catch (\Exception $e) {
            return $this->json(['error' => 'Server error'], 500);
        }
    }
}