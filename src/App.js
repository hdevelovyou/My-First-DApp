// src/App.js
import { useState, useEffect } from 'react'; // Thêm useEffect
import { ethers } from 'ethers';
import MyNFT_ABI from './utils/MyNFT.json';
import './App.css';

const contractAddress = "0x765afAD1b07A74bD08DC46c3Aef530BD44184C0E"; 
const metadataURI = "https://gateway.pinata.cloud/ipfs/bafkreif26bfzg6c7ucgxcilcjb6wouyjq5ptu2xdo7z536zyyfzi4l43ai";

function App() {
  const [walletAddress, setWalletAddress] = useState(null);
  const [mintingStatus, setMintingStatus] = useState(null);
  const [txHash, setTxHash] = useState(null);

  // State Bài 3
  const [searchTokenId, setSearchTokenId] = useState("");
  const [nftInfo, setNftInfo] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(false);

  // --- State mới cho Bài 4 ---
  const [userNFTs, setUserNFTs] = useState([]);
  const [loadingCollection, setLoadingCollection] = useState(false);

  async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setWalletAddress(accounts[0]);
      } catch (error) {
        console.error('User denied account access', error);
      }
    } else {
      alert('Please install MetaMask!');
    }
  }

  // --- Logic Bài 4: Lấy toàn bộ NFT của người dùng ---
  async function fetchUserCollection() {
    if (!walletAddress) return;

    try {
      setLoadingCollection(true);
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const nftContract = new ethers.Contract(contractAddress, MyNFT_ABI, provider);

      // 1. Lấy số lượng NFT ví đang giữ
      const balance = await nftContract.balanceOf(walletAddress);
      const count = balance.toNumber();
      
      const nfts = [];

      // 2. Lặp để lấy từng tokenId và metadata
      for (let i = 0; i < count; i++) {
        const tokenId = await nftContract.tokenOfOwnerByIndex(walletAddress, i);
        const uri = await nftContract.tokenURI(tokenId);
        
        const gatewayURL = uri.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/");
        const response = await fetch(gatewayURL);
        const metadata = await response.json();

        if (metadata.image && metadata.image.startsWith("ipfs://")) {
          metadata.image = metadata.image.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/");
        }

        nfts.push({
          id: tokenId.toString(),
          ...metadata
        });
      }

      setUserNFTs(nfts);
      setLoadingCollection(false);
    } catch (error) {
      console.error("Lỗi khi load collection:", error);
      setLoadingCollection(false);
    }
  }

  // Tự động load bộ sưu tập khi kết nối ví thành công
  useEffect(() => {
    if (walletAddress) {
      fetchUserCollection();
    }
  }, [walletAddress]);

  async function handleMint() {
    if (!walletAddress) {
      alert("Please connect your wallet first.");
      return;
    }
    
    if (typeof window.ethereum !== 'undefined') {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const nftContract = new ethers.Contract(contractAddress, MyNFT_ABI, signer);

      try {
        setMintingStatus('Minting... Vui lòng xác nhận trên MetaMask.');
        const fee = await nftContract.mintFee();
        const tx = await nftContract.safeMint(walletAddress, metadataURI, { value: fee });
        
        await tx.wait();
        setMintingStatus('Mint thành công!');
        setTxHash(tx.hash);
        
        // Cập nhật lại bộ sưu tập sau khi mint xong
        fetchUserCollection(); 
      } catch (error) {
        setMintingStatus(`Mint thất bại: ${error.message}`);
      }
    }
  }

  async function fetchNFTInfo() {
    if (!searchTokenId) {
      alert("Vui lòng nhập Token ID");
      return;
    }

    try {
      setLoadingInfo(true);
      setNftInfo(null);
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const nftContract = new ethers.Contract(contractAddress, MyNFT_ABI, provider);
      const uri = await nftContract.tokenURI(searchTokenId);
      const gatewayURL = uri.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/");
      const response = await fetch(gatewayURL);
      const metadata = await response.json();

      if (metadata.image && metadata.image.startsWith("ipfs://")) {
        metadata.image = metadata.image.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/");
      }

      setNftInfo(metadata);
      setLoadingInfo(false);
    } catch (error) {
      console.error("Lỗi search:", error);
      alert("Không tìm thấy NFT!");
      setLoadingInfo(false);
    }
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1>My NFT DApp</h1>
        
        <button onClick={connectWallet} className="connect-button">
          {walletAddress 
            ? `Connected: ${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}` 
            : 'Connect Wallet'}
        </button>

        {walletAddress && (
          <div className="mint-container">
            <button onClick={handleMint} className="mint-button">Mint My NFT (0.01 ETH)</button>
            {mintingStatus && <p className="status-text">{mintingStatus}</p>}
            {txHash && (
              <p className="tx-link">
                <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noopener noreferrer">Xem trên Etherscan</a>
              </p>
            )}
          </div>
        )}

        <hr style={{ width: '80%', margin: '40px 0', borderColor: '#444' }} />

        {/* --- UI Bài 4: Hiển thị bộ sưu tập --- */}
        <div className="collection-container">
          <h2>Bộ sưu tập của bạn</h2>
          <button onClick={fetchUserCollection} className="refresh-button">Làm mới</button>
          
          {loadingCollection ? (
            <p>Đang quét ví, xin vui lòng chờ...</p>
          ) : (
            <div className="nft-grid" style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', justifyContent: 'center', marginTop: '20px' }}>
              {userNFTs.length > 0 ? (
                userNFTs.map((nft, index) => (
                  <div key={index} className="nft-card" style={{ border: '1px solid #61dafb', padding: '15px', borderRadius: '12px', width: '220px', backgroundColor: '#282c34' }}>
                    <img src={nft.image} alt={nft.name} style={{ width: '100%', borderRadius: '8px' }} />
                    <h4 style={{ margin: '10px 0 5px' }}>{nft.name}</h4>
                    <p style={{ fontSize: '12px', color: '#888' }}>ID: {nft.id}</p>
                  </div>
                ))
              ) : (
                walletAddress && <p>Ví này chưa có NFT!</p>
              )}
            </div>
          )}
        </div>

        <hr style={{ width: '80%', margin: '40px 0', borderColor: '#444' }} />

        {/* --- UI Bài 3 --- */}
        <div className="search-container">
          <h3>Truy vấn NFT bất kỳ</h3>
          <div className="input-group">
            <input 
              type="number" 
              placeholder="Nhập Token ID" 
              value={searchTokenId}
              onChange={(e) => setSearchTokenId(e.target.value)}
              className="token-input"
            />
            <button onClick={fetchNFTInfo} className="fetch-button">Tìm</button>
          </div>

          {loadingInfo && <p>Đang tìm...</p>}
          {nftInfo && (
            <div className="nft-display-card" style={{ marginTop: '20px' }}>
              <h4>{nftInfo.name}</h4>
              <img src={nftInfo.image} alt="NFT" style={{ maxWidth: '200px' }} />
            </div>
          )}
        </div>
      </header>
    </div>
  );
}

export default App;