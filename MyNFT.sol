// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Thêm import Enumerable này vào
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

// Hợp đồng kế thừa thêm ERC721Enumerable
contract MyNFT is ERC721Enumerable, ERC721URIStorage, Ownable {
    uint256 private _tokenIds;

    uint256 public constant MAX_SUPPLY = 100;
    uint256 public mintFee = 0.01 ether;

    constructor() ERC721("MyNFTCollection", "MNC") Ownable(msg.sender) {}

    // Tôi giữ nguyên logic của ông, nhưng lưu ý: 
    // Nếu ông muốn NGƯỜI DÙNG tự mint được thì phải XÓA "onlyOwner" ở đây nhé.
    function safeMint(address to, string memory uri) public payable {
        // kiểm tra phí
        require(msg.value >= mintFee, "Not enough ETH");

        // kiểm tra max supply
        require(_tokenIds < MAX_SUPPLY, "Max supply reached");

        uint256 tokenId = _tokenIds;
        _tokenIds += 1;

        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
    }

    // --- CÁC HÀM OVERRIDE BẮT BUỘC (Copy y hệt đoạn này) ---
    // Do kế thừa từ nhiều class có hàm trùng tên nên Solidity bắt buộc phải override lại

    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721, ERC721Enumerable)
        returns (address)
    {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 value)
        internal
        override(ERC721, ERC721Enumerable)
    {
        super._increaseBalance(account, value);
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721Enumerable, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    // rút tiền về ví owner
    function withdraw() public onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
}